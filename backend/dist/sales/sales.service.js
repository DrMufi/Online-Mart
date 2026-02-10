"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sale_entity_1 = require("./entities/sale.entity");
const sale_item_entity_1 = require("./entities/sale-item.entity");
const inventory_entity_1 = require("../inventory/entities/inventory.entity");
const products_service_1 = require("../products/products.service");
const inventory_service_1 = require("../inventory/inventory.service");
const user_activity_service_1 = require("../users/user-activity.service");
const user_activity_log_entity_1 = require("../users/entities/user-activity-log.entity");
const uuid_1 = require("uuid");
let SalesService = class SalesService {
    constructor(salesRepository, saleItemsRepository, inventoryRepository, dataSource, productsService, inventoryService, userActivityService) {
        this.salesRepository = salesRepository;
        this.saleItemsRepository = saleItemsRepository;
        this.inventoryRepository = inventoryRepository;
        this.dataSource = dataSource;
        this.productsService = productsService;
        this.inventoryService = inventoryService;
        this.userActivityService = userActivityService;
    }
    async create(createSaleDto, userId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            if (createSaleDto.idempotencyKey) {
                const existingSale = await this.salesRepository.findOne({
                    where: { idempotencyKey: createSaleDto.idempotencyKey },
                });
                if (existingSale) {
                    return existingSale;
                }
            }
            const invoiceNumber = await this.generateInvoiceNumber();
            const productIds = createSaleDto.items.map((item) => item.productId);
            const products = await this.productsService.findByIds(productIds);
            const productMap = new Map(products.map((p) => [p.id, p]));
            const saleItems = [];
            let subtotal = 0;
            for (const item of createSaleDto.items) {
                const product = productMap.get(item.productId);
                if (!product) {
                    throw new common_1.NotFoundException(`Product ${item.productId} not found`);
                }
                const inventory = await this.inventoryService.getProductInventory(item.productId);
                if (inventory < item.quantity) {
                    throw new common_1.ConflictException(`Insufficient stock for ${product.name}`);
                }
                const itemTotal = item.quantity * item.unitPrice;
                const discountAmount = itemTotal * (item.discountPercent || 0) / 100;
                const taxAmount = (itemTotal - discountAmount) * (item.taxRate || product.taxRate || 0) / 100;
                const netAmount = itemTotal - discountAmount + taxAmount;
                subtotal += itemTotal;
                const saleItem = this.saleItemsRepository.create({
                    productId: item.productId,
                    productName: product.name,
                    productSku: product.sku,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    costPrice: product.costPrice || 0,
                    totalPrice: itemTotal,
                    discountPercent: item.discountPercent || 0,
                    discountAmount,
                    taxRate: item.taxRate || product.taxRate || 0,
                    taxAmount,
                    netAmount,
                    inventorySnapshot: inventory,
                });
                saleItems.push(saleItem);
            }
            const discountAmount = subtotal * (createSaleDto.discountPercent || 0) / 100;
            const taxAmount = (subtotal - discountAmount) * (createSaleDto.taxPercent || 0) / 100;
            const totalAmount = subtotal - discountAmount + taxAmount;
            const sale = this.salesRepository.create({
                invoiceNumber,
                counterId: createSaleDto.counterId || null,
                createdById: userId,
                subtotal,
                discountAmount,
                discountPercent: createSaleDto.discountPercent || 0,
                taxAmount,
                totalAmount,
                paymentMethod: createSaleDto.paymentMethod || sale_entity_1.PaymentMethod.CASH,
                status: sale_entity_1.SaleStatus.COMPLETED,
                syncStatus: sale_entity_1.SyncStatus.SYNCED,
                idempotencyKey: createSaleDto.idempotencyKey || (0, uuid_1.v4)(),
                notes: createSaleDto.notes,
                customerName: createSaleDto.customerName,
                customerPhone: createSaleDto.customerPhone,
                paymentDetails: createSaleDto.paymentDetails,
                syncedAt: new Date(),
            });
            await queryRunner.manager.save(sale);
            for (const item of saleItems) {
                item.saleId = sale.id;
            }
            await queryRunner.manager.save(saleItems);
            for (const item of createSaleDto.items) {
                await this.inventoryService.deductStock(item.productId, item.quantity);
            }
            await queryRunner.commitTransaction();
            await this.userActivityService.createLog(userId, {
                activityType: user_activity_log_entity_1.ActivityType.SALE,
                description: `Created sale ${invoiceNumber} with total Rs. ${totalAmount.toFixed(2)}`,
            });
            return this.findById(sale.id);
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async createOfflineSale(createSaleDto, userId, offlineId) {
        const sale = await this.create(createSaleDto, userId);
        await this.salesRepository.update(sale.id, {
            offlineId,
            syncStatus: sale_entity_1.SyncStatus.PENDING,
            syncedAt: null,
        });
        return this.findById(sale.id);
    }
    async findAll(startDate, endDate, counterId, status) {
        const query = this.salesRepository
            .createQueryBuilder('sale')
            .leftJoinAndSelect('sale.items', 'items')
            .leftJoinAndSelect('sale.createdBy', 'createdBy')
            .leftJoinAndSelect('sale.counter', 'counter');
        if (startDate && endDate) {
            query.andWhere('sale.createdAt BETWEEN :startDate AND :endDate', {
                startDate,
                endDate,
            });
        }
        if (counterId) {
            query.andWhere('sale.counterId = :counterId', { counterId });
        }
        if (status) {
            query.andWhere('sale.status = :status', { status });
        }
        query.orderBy('sale.createdAt', 'DESC');
        return query.getMany();
    }
    async findById(id) {
        return this.salesRepository.findOne({
            where: { id },
            relations: ['items', 'createdBy', 'counter'],
        });
    }
    async findByInvoice(invoiceNumber) {
        return this.salesRepository.findOne({
            where: { invoiceNumber },
            relations: ['items', 'createdBy', 'counter'],
        });
    }
    async findByOfflineId(offlineId) {
        return this.salesRepository.findOne({
            where: { offlineId },
        });
    }
    async refund(saleId, refundDto, userId) {
        const sale = await this.findById(saleId);
        if (!sale) {
            throw new common_1.NotFoundException('Sale not found');
        }
        if (sale.status === sale_entity_1.SaleStatus.REFUNDED) {
            throw new common_1.ConflictException('Sale already refunded');
        }
        if (sale.status === sale_entity_1.SaleStatus.CANCELLED) {
            throw new common_1.ConflictException('Cannot refund cancelled sale');
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            await queryRunner.manager.update(sale_entity_1.Sale, saleId, {
                status: sale_entity_1.SaleStatus.REFUNDED,
                notes: `Refunded: ${refundDto.reason}`,
            });
            for (const item of sale.items) {
                let inventory = await queryRunner.manager.findOne(inventory_entity_1.Inventory, {
                    where: { productId: item.productId },
                    order: { createdAt: 'ASC' },
                });
                if (!inventory) {
                    inventory = queryRunner.manager.create(inventory_entity_1.Inventory, {
                        productId: item.productId,
                        quantity: 0,
                    });
                }
                inventory.quantity += item.quantity;
                await queryRunner.manager.save(inventory);
            }
            await queryRunner.commitTransaction();
            await this.userActivityService.createLog(userId, {
                activityType: user_activity_log_entity_1.ActivityType.REFUND,
                description: `Refunded sale ${sale.invoiceNumber} - Rs. ${sale.totalAmount.toFixed(2)} - Reason: ${refundDto.reason}`,
            });
            return this.findById(saleId);
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async getPendingSyncSales() {
        return this.salesRepository.find({
            where: { syncStatus: sale_entity_1.SyncStatus.PENDING },
            relations: ['items'],
        });
    }
    async markAsSynced(saleId) {
        await this.salesRepository.update(saleId, {
            syncStatus: sale_entity_1.SyncStatus.SYNCED,
            syncedAt: new Date(),
        });
    }
    async getTodaySales(userId) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const query = this.salesRepository
            .createQueryBuilder('sale')
            .select('COUNT(*)', 'count')
            .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'total')
            .where('sale.createdAt >= :today', { today })
            .andWhere('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED });
        if (userId) {
            query.andWhere('sale.createdById = :userId', { userId });
        }
        return query.getRawOne();
    }
    async cleanupOldReceipts(daysOld = 7) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);
        const result = await this.salesRepository
            .createQueryBuilder('sale')
            .delete()
            .from(sale_entity_1.Sale)
            .where('createdAt < :cutoffDate', { cutoffDate })
            .andWhere('status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
            .execute();
        return result.affected || 0;
    }
    async generateInvoiceNumber() {
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
        const lastSale = await this.salesRepository
            .createQueryBuilder('sale')
            .where('DATE(sale.createdAt) = CURRENT_DATE', {})
            .orderBy('sale.createdAt', 'DESC')
            .getOne();
        const sequence = lastSale ? parseInt(lastSale.invoiceNumber.slice(-4)) + 1 : 1;
        const sequenceStr = sequence.toString().padStart(4, '0');
        return `INV${dateStr}${sequenceStr}`;
    }
};
exports.SalesService = SalesService;
exports.SalesService = SalesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sale_entity_1.Sale)),
    __param(1, (0, typeorm_1.InjectRepository)(sale_item_entity_1.SaleItem)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_entity_1.Inventory)),
    __param(5, (0, common_1.Inject)((0, common_1.forwardRef)(() => inventory_service_1.InventoryService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        products_service_1.ProductsService,
        inventory_service_1.InventoryService,
        user_activity_service_1.UserActivityService])
], SalesService);
//# sourceMappingURL=sales.service.js.map
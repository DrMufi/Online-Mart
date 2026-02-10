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
exports.PurchasesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const purchase_entity_1 = require("./entities/purchase.entity");
const purchase_item_entity_1 = require("./entities/purchase-item.entity");
const supplier_entity_1 = require("./entities/supplier.entity");
const products_service_1 = require("../products/products.service");
const inventory_service_1 = require("../inventory/inventory.service");
let PurchasesService = class PurchasesService {
    constructor(purchasesRepository, purchaseItemsRepository, suppliersRepository, dataSource, productsService, inventoryService) {
        this.purchasesRepository = purchasesRepository;
        this.purchaseItemsRepository = purchaseItemsRepository;
        this.suppliersRepository = suppliersRepository;
        this.dataSource = dataSource;
        this.productsService = productsService;
        this.inventoryService = inventoryService;
    }
    async createSupplier(createSupplierDto) {
        const supplier = this.suppliersRepository.create(createSupplierDto);
        return this.suppliersRepository.save(supplier);
    }
    async findAllSuppliers() {
        return this.suppliersRepository.find({
            where: { isActive: true },
            order: { name: 'ASC' },
        });
    }
    async updateSupplier(id, updateSupplierDto) {
        const supplier = await this.suppliersRepository.findOne({ where: { id } });
        if (!supplier) {
            throw new common_1.NotFoundException('Supplier not found');
        }
        Object.assign(supplier, updateSupplierDto);
        return this.suppliersRepository.save(supplier);
    }
    async createPurchase(createPurchaseDto, userId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const invoiceNumber = await this.generateInvoiceNumber();
            const productIds = createPurchaseDto.items.map((item) => item.productId);
            const products = await this.productsService.findByIds(productIds);
            const productMap = new Map(products.map((p) => [p.id, p]));
            let subtotal = 0;
            const purchaseItems = [];
            for (const item of createPurchaseDto.items) {
                const product = productMap.get(item.productId);
                if (!product) {
                    throw new common_1.NotFoundException(`Product ${item.productId} not found`);
                }
                const itemTotal = item.quantity * item.unitCost;
                subtotal += itemTotal;
                const purchaseItem = this.purchaseItemsRepository.create({
                    productId: item.productId,
                    quantity: item.quantity,
                    unitCost: item.unitCost,
                    totalCost: itemTotal,
                    batchNumber: item.batchNumber,
                    expiryDate: item.expiryDate,
                });
                purchaseItems.push(purchaseItem);
            }
            const purchase = this.purchasesRepository.create({
                invoiceNumber,
                supplierId: createPurchaseDto.supplierId,
                createdById: userId,
                subtotal,
                taxAmount: createPurchaseDto.taxAmount || 0,
                totalAmount: subtotal + (createPurchaseDto.taxAmount || 0),
                status: purchase_entity_1.PurchaseStatus.RECEIVED,
                notes: createPurchaseDto.notes,
            });
            await queryRunner.manager.save(purchase);
            for (const item of purchaseItems) {
                item.purchaseId = purchase.id;
            }
            await queryRunner.manager.save(purchaseItems);
            for (const item of createPurchaseDto.items) {
                await this.inventoryService.adjustStock(item.productId, {
                    quantity: item.quantity,
                    batchNumber: item.batchNumber,
                    expiryDate: item.expiryDate,
                }, queryRunner.manager);
                if (item.unitCost) {
                    await this.productsService.update(item.productId, { costPrice: item.unitCost });
                }
            }
            await queryRunner.commitTransaction();
            return this.findById(purchase.id);
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async findAllPurchases(startDate, endDate) {
        const query = this.purchasesRepository
            .createQueryBuilder('purchase')
            .leftJoinAndSelect('purchase.items', 'items')
            .leftJoinAndSelect('purchase.supplier', 'supplier')
            .leftJoinAndSelect('purchase.createdBy', 'createdBy');
        if (startDate && endDate) {
            query.andWhere('purchase.createdAt BETWEEN :startDate AND :endDate', {
                startDate,
                endDate,
            });
        }
        query.orderBy('purchase.createdAt', 'DESC');
        return query.getMany();
    }
    async findById(id) {
        return this.purchasesRepository.findOne({
            where: { id },
            relations: ['items', 'supplier', 'createdBy'],
        });
    }
    async generateInvoiceNumber() {
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
        const lastPurchase = await this.purchasesRepository
            .createQueryBuilder('purchase')
            .where('DATE(purchase.createdAt) = CURRENT_DATE', {})
            .orderBy('purchase.createdAt', 'DESC')
            .getOne();
        const sequence = lastPurchase ? parseInt(lastPurchase.invoiceNumber.slice(-4)) + 1 : 1;
        const sequenceStr = sequence.toString().padStart(4, '0');
        return `PUR${dateStr}${sequenceStr}`;
    }
};
exports.PurchasesService = PurchasesService;
exports.PurchasesService = PurchasesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(purchase_entity_1.Purchase)),
    __param(1, (0, typeorm_1.InjectRepository)(purchase_item_entity_1.PurchaseItem)),
    __param(2, (0, typeorm_1.InjectRepository)(supplier_entity_1.Supplier)),
    __param(5, (0, common_1.Inject)((0, common_1.forwardRef)(() => inventory_service_1.InventoryService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        products_service_1.ProductsService,
        inventory_service_1.InventoryService])
], PurchasesService);
//# sourceMappingURL=purchases.service.js.map
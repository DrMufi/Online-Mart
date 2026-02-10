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
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_entity_1 = require("./entities/inventory.entity");
const product_entity_1 = require("../products/entities/product.entity");
let InventoryService = class InventoryService {
    constructor(inventoryRepository, productRepository, dataSource) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
        this.dataSource = dataSource;
    }
    async findAll(productId) {
        const query = this.inventoryRepository
            .createQueryBuilder('inventory')
            .leftJoinAndSelect('inventory.product', 'product')
            .where('inventory.quantity > 0');
        if (productId) {
            query.andWhere('inventory.productId = :productId', { productId });
        }
        return query.getMany();
    }
    async getProductInventory(productId) {
        const result = await this.inventoryRepository
            .createQueryBuilder('inventory')
            .select('COALESCE(SUM(inventory.quantity), 0)', 'total')
            .where('inventory.productId = :productId', { productId })
            .getRawOne();
        return parseInt(result.total) || 0;
    }
    async findById(id) {
        return this.inventoryRepository.findOne({
            where: { id },
            relations: ['product'],
        });
    }
    async update(id, updateInventoryDto) {
        const inventory = await this.findById(id);
        if (!inventory) {
            throw new common_1.NotFoundException('Inventory record not found');
        }
        Object.assign(inventory, updateInventoryDto);
        return this.inventoryRepository.save(inventory);
    }
    async adjustStock(productId, adjustmentDto, manager) {
        const queryRunner = manager || this.dataSource.createQueryRunner();
        if (!manager) {
            await queryRunner.connect();
            await queryRunner.startTransaction();
        }
        try {
            let inventory = await queryRunner.manager.findOne(inventory_entity_1.Inventory, {
                where: {
                    productId,
                    batchNumber: adjustmentDto.batchNumber || null,
                },
            });
            if (!inventory) {
                inventory = queryRunner.manager.create(inventory_entity_1.Inventory, {
                    productId,
                    batchNumber: adjustmentDto.batchNumber,
                    expiryDate: adjustmentDto.expiryDate,
                    location: adjustmentDto.location,
                    quantity: 0,
                });
            }
            const newQuantity = inventory.quantity + adjustmentDto.quantity;
            if (newQuantity < 0) {
                throw new common_1.ConflictException('Insufficient stock for adjustment');
            }
            inventory.quantity = newQuantity;
            inventory.batchNumber = adjustmentDto.batchNumber || inventory.batchNumber;
            inventory.expiryDate = adjustmentDto.expiryDate || inventory.expiryDate;
            inventory.location = adjustmentDto.location || inventory.location;
            await queryRunner.manager.save(inventory);
            if (!manager) {
                await queryRunner.commitTransaction();
            }
            return this.findById(inventory.id);
        }
        catch (error) {
            if (!manager) {
                await queryRunner.rollbackTransaction();
            }
            throw error;
        }
        finally {
            if (!manager) {
                await queryRunner.release();
            }
        }
    }
    async deductStock(productId, quantity, manager) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const inventories = await queryRunner.manager.find(inventory_entity_1.Inventory, {
                where: { productId },
                order: { createdAt: 'ASC' },
            });
            let remainingQuantity = quantity;
            for (const inventory of inventories) {
                if (remainingQuantity <= 0)
                    break;
                const available = inventory.quantity - inventory.reservedQuantity;
                if (available <= 0)
                    continue;
                const deduct = Math.min(available, remainingQuantity);
                inventory.quantity -= deduct;
                remainingQuantity -= deduct;
                await queryRunner.manager.save(inventory);
            }
            if (remainingQuantity > 0) {
                throw new common_1.ConflictException('Insufficient stock');
            }
            await queryRunner.commitTransaction();
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async addStock(productId, quantity, manager) {
        const queryRunner = manager || this.dataSource.createQueryRunner();
        if (!manager) {
            await queryRunner.connect();
            await queryRunner.startTransaction();
        }
        try {
            let inventory = await queryRunner.manager.findOne(inventory_entity_1.Inventory, {
                where: { productId },
                order: { createdAt: 'ASC' },
            });
            if (!inventory) {
                inventory = queryRunner.manager.create(inventory_entity_1.Inventory, {
                    productId,
                    quantity: 0,
                });
            }
            inventory.quantity += quantity;
            await queryRunner.manager.save(inventory);
            if (!manager) {
                await queryRunner.commitTransaction();
            }
        }
        catch (error) {
            if (!manager) {
                await queryRunner.rollbackTransaction();
            }
            throw error;
        }
        finally {
            if (!manager) {
                await queryRunner.release();
            }
        }
    }
    async getLowStockProducts() {
        const products = await this.inventoryRepository
            .createQueryBuilder('inventory')
            .leftJoinAndSelect('inventory.product', 'product')
            .select([
            'product.id',
            'product.name',
            'product.sku',
            'product.reorderLevel',
            'product.reorderQuantity',
            'SUM(inventory.quantity) as totalStock',
        ])
            .groupBy('product.id')
            .having('COALESCE(SUM(inventory.quantity), 0) <= product.reorderLevel')
            .getRawMany();
        return products.map((p) => ({
            ...p,
            totalStock: parseInt(p.totalStock) || 0,
        }));
    }
    async getTotalInventoryValue() {
        const result = await this.inventoryRepository
            .createQueryBuilder('inventory')
            .leftJoin('inventory.product', 'product')
            .select('SUM(inventory.quantity * COALESCE(product.costPrice, 0))', 'totalValue')
            .addSelect('SUM(inventory.quantity)', 'totalItems')
            .where('inventory.quantity > 0')
            .getRawOne();
        return {
            totalValue: parseFloat(result.totalValue) || 0,
            totalItems: parseInt(result.totalItems) || 0,
        };
    }
    async updateProductPrice(productId, data) {
        const product = await this.productRepository.findOne({ where: { id: productId } });
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        if (data.costPrice !== undefined) {
            product.costPrice = data.costPrice;
        }
        if (data.sellingPrice !== undefined) {
            product.sellingPrice = data.sellingPrice;
        }
        return this.productRepository.save(product);
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(inventory_entity_1.Inventory)),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], InventoryService);
//# sourceMappingURL=inventory.service.js.map
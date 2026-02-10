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
exports.ProductsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const product_entity_1 = require("./entities/product.entity");
const inventory_service_1 = require("../inventory/inventory.service");
const user_activity_service_1 = require("../users/user-activity.service");
const user_activity_log_entity_1 = require("../users/entities/user-activity-log.entity");
let ProductsService = class ProductsService {
    constructor(productsRepository, inventoryService, userActivityService) {
        this.productsRepository = productsRepository;
        this.inventoryService = inventoryService;
        this.userActivityService = userActivityService;
    }
    async create(createProductDto) {
        const existing = await this.productsRepository.findOne({
            where: [
                { sku: createProductDto.sku },
                { barcode: createProductDto.barcode },
            ],
        });
        if (existing) {
            throw new common_1.ConflictException('Product with this SKU or barcode already exists');
        }
        const product = this.productsRepository.create(createProductDto);
        const savedProduct = await this.productsRepository.save(product);
        await this.userActivityService.createLog(null, {
            activityType: user_activity_log_entity_1.ActivityType.CREATE,
            description: `Created new product: ${savedProduct.name} (SKU: ${savedProduct.sku})`,
        });
        if (createProductDto.initialStock && createProductDto.initialStock > 0) {
            await this.inventoryService.adjustStock(savedProduct.id, { quantity: createProductDto.initialStock });
        }
        return savedProduct;
    }
    async findAll(search, category) {
        const query = this.productsRepository.createQueryBuilder('product');
        if (search) {
            query.andWhere('(product.name ILIKE :search OR product.sku ILIKE :search OR product.barcode ILIKE :search)', { search: `%${search}%` });
        }
        if (category) {
            query.andWhere('product.category = :category', { category });
        }
        query.andWhere('product.isActive = true');
        query.orderBy('product.name', 'ASC');
        return query.getMany();
    }
    async findByBarcode(barcode) {
        return this.productsRepository.findOne({
            where: { barcode, isActive: true },
        });
    }
    async findById(id) {
        return this.productsRepository.findOne({ where: { id } });
    }
    async findByIds(ids) {
        return this.productsRepository.find({
            where: { id: (0, typeorm_2.In)(ids), isActive: true },
        });
    }
    async update(id, updateProductDto) {
        const product = await this.findById(id);
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        const newSku = updateProductDto.sku;
        const newBarcode = updateProductDto.barcode;
        if (newSku || newBarcode) {
            const existing = await this.productsRepository.findOne({
                where: [
                    { sku: newSku || product.sku },
                    { barcode: newBarcode || product.barcode },
                ],
            });
            if (existing && existing.id !== id) {
                throw new common_1.ConflictException('Product with this SKU or barcode already exists');
            }
        }
        Object.assign(product, updateProductDto);
        const savedProduct = await this.productsRepository.save(product);
        await this.userActivityService.createLog(null, {
            activityType: user_activity_log_entity_1.ActivityType.UPDATE,
            description: `Updated product: ${savedProduct.name}`,
        });
        return savedProduct;
    }
    async deactivate(id) {
        const product = await this.findById(id);
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        await this.productsRepository.update(id, { isActive: false });
        await this.userActivityService.createLog(null, {
            activityType: user_activity_log_entity_1.ActivityType.DELETE,
            description: `Deactivated product: ${product.name}`,
        });
    }
    async getCategories() {
        const result = await this.productsRepository
            .createQueryBuilder('product')
            .select('DISTINCT product.category', 'category')
            .where('product.category IS NOT NULL')
            .getRawMany();
        return result.map((r) => r.category).filter(Boolean);
    }
    async getLowStockProducts(reorderLevel) {
        const query = this.productsRepository
            .createQueryBuilder('product')
            .leftJoin('product.inventory', 'inventory')
            .addSelect('SUM(inventory.quantity)', 'totalStock')
            .groupBy('product.id')
            .having('COALESCE(SUM(inventory.quantity), 0) <= product.reorderLevel')
            .andWhere('product.isActive = true');
        if (reorderLevel !== undefined) {
            query.having('COALESCE(SUM(inventory.quantity), 0) <= :reorderLevel', { reorderLevel });
        }
        return query.getMany();
    }
};
exports.ProductsService = ProductsService;
exports.ProductsService = ProductsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(1, (0, common_1.Inject)((0, common_1.forwardRef)(() => inventory_service_1.InventoryService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        inventory_service_1.InventoryService,
        user_activity_service_1.UserActivityService])
], ProductsService);
//# sourceMappingURL=products.service.js.map
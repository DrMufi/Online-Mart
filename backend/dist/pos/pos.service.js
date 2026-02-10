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
var PosService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosService = void 0;
const common_1 = require("@nestjs/common");
const products_service_1 = require("../products/products.service");
const sales_service_1 = require("../sales/sales.service");
const inventory_service_1 = require("../inventory/inventory.service");
let PosService = PosService_1 = class PosService {
    constructor(productsService, salesService, inventoryService) {
        this.productsService = productsService;
        this.salesService = salesService;
        this.inventoryService = inventoryService;
        this.logger = new common_1.Logger(PosService_1.name);
    }
    async searchProducts(query) {
        return this.productsService.findAll(query);
    }
    async getProductByBarcode(barcode) {
        return this.productsService.findByBarcode(barcode);
    }
    async getProductInventory(productId) {
        return this.inventoryService.getProductInventory(productId);
    }
    async processSale(createSaleDto, userId, offlineMode = false) {
        if (offlineMode) {
            return this.validateSale(createSaleDto);
        }
        return this.salesService.create(createSaleDto, userId);
    }
    async processOfflineSale(createSaleDto, userId, offlineId) {
        return this.salesService.createOfflineSale(createSaleDto, userId, offlineId);
    }
    async validateSale(createSaleDto) {
        const items = [];
        let subtotal = 0;
        for (const item of createSaleDto.items) {
            const product = await this.productsService.findById(item.productId);
            if (!product) {
                throw new Error(`Product not found: ${item.productId}`);
            }
            const inventory = await this.inventoryService.getProductInventory(item.productId);
            if (inventory < item.quantity) {
                throw new Error(`Insufficient stock for ${product.name}`);
            }
            const itemTotal = item.quantity * item.unitPrice;
            subtotal += itemTotal;
            items.push({
                ...item,
                productName: product.name,
                productSku: product.sku,
                totalPrice: itemTotal,
            });
        }
        const discountAmount = subtotal * (createSaleDto.discountPercent || 0) / 100;
        const taxAmount = (subtotal - discountAmount) * (createSaleDto.taxPercent || 0) / 100;
        const totalAmount = subtotal - discountAmount + taxAmount;
        return {
            items,
            subtotal,
            discountAmount,
            discountPercent: createSaleDto.discountPercent || 0,
            taxAmount,
            taxPercent: createSaleDto.taxPercent || 0,
            totalAmount,
            paymentMethod: createSaleDto.paymentMethod,
            customerName: createSaleDto.customerName,
            customerPhone: createSaleDto.customerPhone,
        };
    }
    async calculateTotals(items) {
        let subtotal = 0;
        let totalDiscount = 0;
        let totalTax = 0;
        for (const item of items) {
            const itemTotal = item.quantity * item.unitPrice;
            const discountAmount = itemTotal * (item.discountPercent || 0) / 100;
            const taxableAmount = itemTotal - discountAmount;
            const taxAmount = taxableAmount * (item.taxRate || 0) / 100;
            subtotal += itemTotal;
            totalDiscount += discountAmount;
            totalTax += taxAmount;
        }
        return {
            subtotal,
            discountAmount: totalDiscount,
            taxAmount: totalTax,
            totalAmount: subtotal - totalDiscount + totalTax,
        };
    }
};
exports.PosService = PosService;
exports.PosService = PosService = PosService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Inject)((0, common_1.forwardRef)(() => sales_service_1.SalesService))),
    __param(2, (0, common_1.Inject)((0, common_1.forwardRef)(() => inventory_service_1.InventoryService))),
    __metadata("design:paramtypes", [products_service_1.ProductsService,
        sales_service_1.SalesService,
        inventory_service_1.InventoryService])
], PosService);
//# sourceMappingURL=pos.service.js.map
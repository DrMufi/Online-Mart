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
exports.PosController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const pos_service_1 = require("./pos.service");
const create_sale_dto_1 = require("../sales/dto/create-sale.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
let PosController = class PosController {
    constructor(posService) {
        this.posService = posService;
    }
    searchProducts(query) {
        return this.posService.searchProducts(query);
    }
    getProductByBarcode(barcode) {
        return this.posService.getProductByBarcode(barcode);
    }
    getProductInventory(productId) {
        return this.posService.getProductInventory(productId);
    }
    calculateTotals(items) {
        return this.posService.calculateTotals(items);
    }
    processSale(createSaleDto, req, offline) {
        return this.posService.processSale(createSaleDto, req.user.id, offline);
    }
    processOfflineSale(createSaleDto, req, offlineId) {
        return this.posService.processOfflineSale(createSaleDto, req.user.id, offlineId);
    }
};
exports.PosController = PosController;
__decorate([
    (0, common_1.Get)('products/search'),
    (0, swagger_1.ApiOperation)({ summary: 'Search products for POS' }),
    (0, swagger_1.ApiQuery)({ name: 'q', required: false }),
    __param(0, (0, common_1.Query)('q')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "searchProducts", null);
__decorate([
    (0, common_1.Get)('products/barcode/:barcode'),
    (0, swagger_1.ApiOperation)({ summary: 'Get product by barcode' }),
    __param(0, (0, common_1.Param)('barcode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "getProductByBarcode", null);
__decorate([
    (0, common_1.Get)('products/:productId/inventory'),
    (0, swagger_1.ApiOperation)({ summary: 'Get product inventory' }),
    __param(0, (0, common_1.Param)('productId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "getProductInventory", null);
__decorate([
    (0, common_1.Post)('calculate-totals'),
    (0, swagger_1.ApiOperation)({ summary: 'Calculate sale totals' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "calculateTotals", null);
__decorate([
    (0, common_1.Post)('process-sale'),
    (0, swagger_1.ApiOperation)({ summary: 'Process a sale' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Query)('offline')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_sale_dto_1.CreateSaleDto, Object, Boolean]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "processSale", null);
__decorate([
    (0, common_1.Post)('process-offline-sale'),
    (0, swagger_1.ApiOperation)({ summary: 'Process offline sale' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Query)('offlineId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_sale_dto_1.CreateSaleDto, Object, String]),
    __metadata("design:returntype", void 0)
], PosController.prototype, "processOfflineSale", null);
exports.PosController = PosController = __decorate([
    (0, swagger_1.ApiTags)('pos'),
    (0, common_1.Controller)('pos'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [pos_service_1.PosService])
], PosController);
//# sourceMappingURL=pos.controller.js.map
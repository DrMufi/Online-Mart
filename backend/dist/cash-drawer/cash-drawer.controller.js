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
exports.CashDrawerController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const user_entity_1 = require("../users/entities/user.entity");
const cash_drawer_service_1 = require("./cash-drawer.service");
const cash_drawer_dto_1 = require("./dto/cash-drawer.dto");
let CashDrawerController = class CashDrawerController {
    constructor(cashDrawerService) {
        this.cashDrawerService = cashDrawerService;
    }
    async openDrawer(req, dto) {
        return this.cashDrawerService.openDrawer(req.user.id, dto);
    }
    async closeDrawer(req, dto) {
        return this.cashDrawerService.closeDrawer(req.user.id, req.user.role, dto);
    }
    async getCurrentSession() {
        return this.cashDrawerService.getCurrentSession();
    }
    async getBalance() {
        return this.cashDrawerService.getCurrentBalance();
    }
    async withdraw(req, dto) {
        return this.cashDrawerService.withdraw(req.user.id, dto);
    }
    async deposit(req, dto) {
        return this.cashDrawerService.deposit(req.user.id, dto);
    }
    async getTransactions(startDate, endDate, limit) {
        return this.cashDrawerService.getTransactions(startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined, limit ? parseInt(limit) : 50);
    }
    async getSessionHistory(limit) {
        return this.cashDrawerService.getSessionHistory(limit ? parseInt(limit) : 10);
    }
    async triggerDrawer(req) {
        await this.cashDrawerService.triggerDrawer();
        return {
            success: true,
            message: 'Cash drawer triggered successfully',
            triggeredBy: req.user.username,
            triggeredAt: new Date()
        };
    }
    async verifyClose(dto) {
        return this.cashDrawerService.managerVerifyClose(dto.managerId, dto.managerPin, dto.approved, dto.notes);
    }
};
exports.CashDrawerController = CashDrawerController;
__decorate([
    (0, common_1.Post)('open'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cash_drawer_dto_1.OpenDrawerDto]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "openDrawer", null);
__decorate([
    (0, common_1.Post)('close'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cash_drawer_dto_1.CloseDrawerDto]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "closeDrawer", null);
__decorate([
    (0, common_1.Get)('session'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "getCurrentSession", null);
__decorate([
    (0, common_1.Get)('balance'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "getBalance", null);
__decorate([
    (0, common_1.Post)('withdraw'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cash_drawer_dto_1.WithdrawDto]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "withdraw", null);
__decorate([
    (0, common_1.Post)('deposit'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cash_drawer_dto_1.DepositDto]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "deposit", null);
__decorate([
    (0, common_1.Get)('transactions'),
    __param(0, (0, common_1.Query)('startDate')),
    __param(1, (0, common_1.Query)('endDate')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "getTransactions", null);
__decorate([
    (0, common_1.Get)('history'),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "getSessionHistory", null);
__decorate([
    (0, common_1.Post)('trigger'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.MANAGER, user_entity_1.UserRole.ADMIN),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "triggerDrawer", null);
__decorate([
    (0, common_1.Post)('verify-close'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.MANAGER, user_entity_1.UserRole.ADMIN),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [cash_drawer_dto_1.ManagerVerifyDto]),
    __metadata("design:returntype", Promise)
], CashDrawerController.prototype, "verifyClose", null);
exports.CashDrawerController = CashDrawerController = __decorate([
    (0, common_1.Controller)('cash-drawer'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [cash_drawer_service_1.CashDrawerService])
], CashDrawerController);
//# sourceMappingURL=cash-drawer.controller.js.map
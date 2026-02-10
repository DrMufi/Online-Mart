"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CashDrawerModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const cash_drawer_controller_1 = require("./cash-drawer.controller");
const cash_drawer_service_1 = require("./cash-drawer.service");
const cash_drawer_entity_1 = require("./entities/cash-drawer.entity");
const user_entity_1 = require("../users/entities/user.entity");
const users_service_1 = require("../users/users.service");
let CashDrawerModule = class CashDrawerModule {
};
exports.CashDrawerModule = CashDrawerModule;
exports.CashDrawerModule = CashDrawerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([cash_drawer_entity_1.CashDrawerTransaction, cash_drawer_entity_1.CashDrawerSession, user_entity_1.User]),
        ],
        controllers: [cash_drawer_controller_1.CashDrawerController],
        providers: [cash_drawer_service_1.CashDrawerService, users_service_1.UsersService],
        exports: [cash_drawer_service_1.CashDrawerService],
    })
], CashDrawerModule);
//# sourceMappingURL=cash-drawer.module.js.map
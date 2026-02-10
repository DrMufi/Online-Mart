"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserActivityModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const user_activity_log_entity_1 = require("./entities/user-activity-log.entity");
const user_activity_service_1 = require("./user-activity.service");
const user_activity_controller_1 = require("./user-activity.controller");
let UserActivityModule = class UserActivityModule {
};
exports.UserActivityModule = UserActivityModule;
exports.UserActivityModule = UserActivityModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([user_activity_log_entity_1.UserActivityLog])],
        providers: [user_activity_service_1.UserActivityService],
        controllers: [user_activity_controller_1.UserActivityController],
        exports: [user_activity_service_1.UserActivityService],
    })
], UserActivityModule);
//# sourceMappingURL=user-activity.module.js.map
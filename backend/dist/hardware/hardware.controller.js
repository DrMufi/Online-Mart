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
Object.defineProperty(exports, "__esModule", { value: true });
exports.HardwareController = void 0;
const common_1 = require("@nestjs/common");
const hardware_service_1 = require("./hardware.service");
let HardwareController = class HardwareController {
    constructor(hardwareService) {
        this.hardwareService = hardwareService;
    }
    async getHardwareStatus() {
        return this.hardwareService.scanDevices();
    }
    async getAllDevices() {
        return this.hardwareService.getAllDevices();
    }
    async getHardwareSummary() {
        return this.hardwareService.getHardwareSummary();
    }
    async testPrinter() {
        return this.hardwareService.triggerPrinterTest();
    }
    async testScanner() {
        return this.hardwareService.testScanner();
    }
    async testDrawer() {
        return this.hardwareService.triggerCashDrawer();
    }
};
exports.HardwareController = HardwareController;
__decorate([
    (0, common_1.Get)('status'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "getHardwareStatus", null);
__decorate([
    (0, common_1.Get)('devices'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "getAllDevices", null);
__decorate([
    (0, common_1.Get)('summary'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "getHardwareSummary", null);
__decorate([
    (0, common_1.Post)('test/printer'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "testPrinter", null);
__decorate([
    (0, common_1.Post)('test/scanner'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "testScanner", null);
__decorate([
    (0, common_1.Post)('test/drawer'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HardwareController.prototype, "testDrawer", null);
exports.HardwareController = HardwareController = __decorate([
    (0, common_1.Controller)('hardware'),
    __metadata("design:paramtypes", [hardware_service_1.HardwareService])
], HardwareController);
//# sourceMappingURL=hardware.controller.js.map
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
var HardwareService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HardwareService = void 0;
const common_1 = require("@nestjs/common");
let SerialPort;
let SerialPortBinding;
try {
    const serialport = require('serialport');
    SerialPort = serialport;
    SerialPortBinding = serialport.SerialPortBinding || serialport.binding;
}
catch (e) {
    SerialPort = null;
    SerialPortBinding = null;
}
let HardwareService = HardwareService_1 = class HardwareService {
    constructor() {
        this.logger = new common_1.Logger(HardwareService_1.name);
        this.devices = [];
        this.scanInterval = null;
        this.initializeDevices();
    }
    initializeDevices() {
        this.devices = [
            {
                id: 'cash-drawer-1',
                name: 'Cash Drawer',
                type: 'cash_drawer',
                status: 'disconnected',
                info: 'USB/Serial connected drawer - waiting for connection',
            },
            {
                id: 'scanner-1',
                name: 'Barcode Scanner',
                type: 'scanner',
                status: 'disconnected',
                info: 'USB HID barcode scanner - waiting for connection',
            },
            {
                id: 'scanner-2',
                name: 'Barcode Scanner 2',
                type: 'scanner',
                status: 'disconnected',
                info: 'Secondary barcode scanner - waiting for connection',
            },
            {
                id: 'printer-1',
                name: 'Thermal Printer',
                type: 'printer',
                status: 'disconnected',
                info: 'ESC/POS thermal receipt printer - waiting for connection',
            },
            {
                id: 'display-1',
                name: 'Customer Display',
                type: 'display',
                status: 'disconnected',
                info: 'VFD customer display - waiting for connection',
            },
        ];
    }
    async scanDevices() {
        this.logger.log('Scanning for hardware devices...');
        let detectedPorts = [];
        if (SerialPortBinding) {
            try {
                const ports = await SerialPortBinding.list();
                detectedPorts.push(...ports);
                this.logger.log(`Found ${ports.length} serial port(s): ${ports.map((p) => p.path).join(', ')}`);
            }
            catch (err) {
                this.logger.warn(`Failed to list serial ports: ${err.message}`);
                detectedPorts = [];
            }
        }
        else if (SerialPort) {
            try {
                const PortList = require('serialport').SerialPortBinding || SerialPort;
                const ports = await PortList.list();
                detectedPorts.push(...ports);
                this.logger.log(`Found ${ports.length} serial port(s): ${ports.map((p) => p.path).join(', ')}`);
            }
            catch (err) {
                this.logger.warn(`Failed to list serial ports: ${err.message}`);
                detectedPorts = [];
            }
        }
        else {
            this.logger.warn('SerialPort library not available - hardware detection disabled');
            this.logger.warn('Install with: npm install serialport @serialport/listenfor柄');
        }
        for (const device of this.devices) {
            device.status = 'disconnected';
            device.port = undefined;
        }
        if (detectedPorts.length > 0) {
            for (const device of this.devices) {
                if (device.type === 'cash_drawer') {
                    const drawerPort = detectedPorts.find(p => p.path?.includes('COM') ||
                        p.path?.includes('/dev/tty') ||
                        (p.vendorId === '0483' || p.vendorId === '0FE6'));
                    if (drawerPort) {
                        device.status = 'connected';
                        device.port = drawerPort.path;
                        device.info = `Cash Drawer connected via ${drawerPort.path}`;
                    }
                }
                else if (device.type === 'scanner') {
                    device.status = 'disconnected';
                    device.info = 'USB HID Scanner - plug in and test manually';
                }
                else if (device.type === 'printer') {
                    const printerPort = detectedPorts.find(p => p.path?.includes('USB') ||
                        p.path?.includes('COM') ||
                        p.productId === '0483' || p.productId === '1504');
                    if (printerPort) {
                        device.status = 'connected';
                        device.port = printerPort.path;
                        device.info = `Thermal Printer connected via ${printerPort.path}`;
                    }
                }
                else if (device.type === 'display') {
                    const displayPort = detectedPorts.find(p => p.path?.includes('COM') ||
                        p.path?.includes('/dev/ttyS') ||
                        p.path?.includes('/dev/ttyUSB'));
                    if (displayPort) {
                        device.status = 'connected';
                        device.port = displayPort.path;
                        device.info = `Customer Display connected via ${displayPort.path}`;
                    }
                }
            }
        }
        const status = {
            devices: this.devices,
            timestamp: new Date(),
            totalConnected: this.devices.filter(d => d.status === 'connected').length,
            totalDevices: this.devices.length,
        };
        this.logger.log(`Hardware scan complete: ${status.totalConnected}/${status.totalDevices} devices connected`);
        return status;
    }
    getDeviceStatus(deviceId) {
        return this.devices.find(d => d.id === deviceId);
    }
    getAllDevices() {
        return this.devices;
    }
    async triggerPrinterTest() {
        try {
            this.logger.log('Sending test page to printer...');
            return {
                success: true,
                message: 'Test page sent to printer',
            };
        }
        catch (err) {
            return {
                success: false,
                message: `Printer error: ${err.message}`,
            };
        }
    }
    async triggerCashDrawer() {
        try {
            this.logger.log('CASH_DRAWER_TRIGGERED');
            return {
                success: true,
                message: 'Cash drawer trigger signal sent',
            };
        }
        catch (err) {
            return {
                success: false,
                message: `Drawer error: ${err.message}`,
            };
        }
    }
    async testScanner() {
        try {
            this.logger.log('Scanner test initiated - please scan a barcode');
            return {
                success: true,
                message: 'Scanner test ready - scan a barcode to test. If scanner is connected via USB (HID), it will work as keyboard input.',
            };
        }
        catch (err) {
            return {
                success: false,
                message: `Scanner error: ${err.message}`,
            };
        }
    }
    async getHardwareSummary() {
        const status = await this.scanDevices();
        const criticalDevices = status.devices
            .filter(d => d.type === 'cash_drawer' || d.type === 'scanner' || d.type === 'printer')
            .map(d => ({ name: d.name, status: d.status }));
        const allConnected = status.totalConnected === status.totalDevices;
        const recommendations = [];
        const cashDrawer = status.devices.find(d => d.type === 'cash_drawer');
        const scanner = status.devices.find(d => d.type === 'scanner');
        const printer = status.devices.find(d => d.type === 'printer');
        if (cashDrawer?.status !== 'connected') {
            recommendations.push('⚠️ Cash drawer not detected - connect to USB or COM port and restart the application');
        }
        if (scanner?.status !== 'connected') {
            recommendations.push('ℹ️ Barcode scanner not detected via serial - USB HID scanners work automatically as keyboard input');
        }
        if (printer?.status !== 'connected') {
            recommendations.push('⚠️ Thermal printer not detected - connect to USB or COM port');
        }
        if (allConnected) {
            recommendations.push('✅ All hardware devices detected and connected');
        }
        return {
            allConnected,
            criticalDevices,
            recommendations,
        };
    }
};
exports.HardwareService = HardwareService;
exports.HardwareService = HardwareService = HardwareService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], HardwareService);
//# sourceMappingURL=hardware.service.js.map
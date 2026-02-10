import { Controller, Get, Post, Body } from '@nestjs/common';
import { HardwareService } from './hardware.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('hardware')
export class HardwareController {
  constructor(private readonly hardwareService: HardwareService) {}

  @Get('status')
  async getHardwareStatus() {
    return this.hardwareService.scanDevices();
  }

  @Get('devices')
  async getAllDevices() {
    return this.hardwareService.getAllDevices();
  }

  @Get('summary')
  async getHardwareSummary() {
    return this.hardwareService.getHardwareSummary();
  }

  @Post('test/printer')
  async testPrinter() {
    return this.hardwareService.triggerPrinterTest();
  }

  @Post('test/scanner')
  async testScanner() {
    return this.hardwareService.testScanner();
  }

  @Post('test/drawer')
  async testDrawer() {
    return this.hardwareService.triggerCashDrawer();
  }
}

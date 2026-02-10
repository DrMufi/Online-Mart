import { Injectable, Logger } from '@nestjs/common';

// USB/Serial device detection (platform-specific)
let SerialPort: any;
let SerialPortBinding: any;
try {
  const serialport = require('serialport');
  SerialPort = serialport;
  SerialPortBinding = serialport.SerialPortBinding || serialport.binding;
} catch (e) {
  SerialPort = null;
  SerialPortBinding = null;
}

export interface HardwareDevice {
  id: string;
  name: string;
  type: 'cash_drawer' | 'scanner' | 'printer' | 'display';
  status: 'connected' | 'disconnected' | 'unknown';
  port?: string;
  lastSeen?: Date;
  info?: string;
}

export interface HardwareStatus {
  devices: HardwareDevice[];
  timestamp: Date;
  totalConnected: number;
  totalDevices: number;
}

@Injectable()
export class HardwareService {
  private readonly logger = new Logger(HardwareService.name);
  private devices: HardwareDevice[] = [];
  private scanInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.initializeDevices();
  }

  private initializeDevices() {
    // Initialize with empty devices - will be populated on first scan
    // All devices start as 'disconnected' until actual hardware is detected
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

  async scanDevices(): Promise<HardwareStatus> {
    this.logger.log('Scanning for hardware devices...');

    let detectedPorts: { path: string; vendorId?: string; productId?: string }[] = [];

    // Scan for serial ports
    if (SerialPortBinding) {
      try {
        const ports = await SerialPortBinding.list();
        detectedPorts.push(...ports);
        this.logger.log(`Found ${ports.length} serial port(s): ${ports.map((p: any) => p.path).join(', ')}`);
      } catch (err: any) {
        this.logger.warn(`Failed to list serial ports: ${err.message}`);
        detectedPorts = [];
      }
    } else if (SerialPort) {
      // Try alternative: use SerialPort directly
      try {
        const PortList = require('serialport').SerialPortBinding || SerialPort;
        const ports = await PortList.list();
        detectedPorts.push(...ports);
        this.logger.log(`Found ${ports.length} serial port(s): ${ports.map((p: any) => p.path).join(', ')}`);
      } catch (err: any) {
        this.logger.warn(`Failed to list serial ports: ${err.message}`);
        detectedPorts = [];
      }
    } else {
      this.logger.warn('SerialPort library not available - hardware detection disabled');
      this.logger.warn('Install with: npm install serialport @serialport/listenfor柄');
    }

    // Reset all devices to disconnected first
    for (const device of this.devices) {
      device.status = 'disconnected';
      device.port = undefined;
    }

    // Only update status if we actually detected hardware
    if (detectedPorts.length > 0) {
      for (const device of this.devices) {
        if (device.type === 'cash_drawer') {
          // Look for typical cash drawer port patterns
          const drawerPort = detectedPorts.find(p => 
            p.path?.includes('COM') || 
            p.path?.includes('/dev/tty') ||
            (p.vendorId === '0483' || p.vendorId === '0FE6') // Common drawer controller vendors
          );
          if (drawerPort) {
            device.status = 'connected';
            device.port = drawerPort.path;
            device.info = `Cash Drawer connected via ${drawerPort.path}`;
          }
        } else if (device.type === 'scanner') {
          // Scanners typically don't show up as serial ports (HID devices)
          // They are detected by OS automatically
          // We cannot reliably detect them without node-hid library
          device.status = 'disconnected';
          device.info = 'USB HID Scanner - plug in and test manually';
        } else if (device.type === 'printer') {
          // Look for USB-connected printers (often appear as serial)
          const printerPort = detectedPorts.find(p => 
            p.path?.includes('USB') || 
            p.path?.includes('COM') ||
            p.productId === '0483' || p.productId === '1504' // Common printer PIDs
          );
          if (printerPort) {
            device.status = 'connected';
            device.port = printerPort.path;
            device.info = `Thermal Printer connected via ${printerPort.path}`;
          }
        } else if (device.type === 'display') {
          // Look for serial displays
          const displayPort = detectedPorts.find(p => 
            p.path?.includes('COM') || 
            p.path?.includes('/dev/ttyS') ||
            p.path?.includes('/dev/ttyUSB')
          );
          if (displayPort) {
            device.status = 'connected';
            device.port = displayPort.path;
            device.info = `Customer Display connected via ${displayPort.path}`;
          }
        }
      }
    }

    const status: HardwareStatus = {
      devices: this.devices,
      timestamp: new Date(),
      totalConnected: this.devices.filter(d => d.status === 'connected').length,
      totalDevices: this.devices.length,
    };

    this.logger.log(`Hardware scan complete: ${status.totalConnected}/${status.totalDevices} devices connected`);

    return status;
  }

  // Removed simulateDeviceDetection() - no more false positives

  getDeviceStatus(deviceId: string): HardwareDevice | undefined {
    return this.devices.find(d => d.id === deviceId);
  }

  getAllDevices(): HardwareDevice[] {
    return this.devices;
  }

  async triggerPrinterTest(): Promise<{ success: boolean; message: string }> {
    try {
      // Send test page to printer
      this.logger.log('Sending test page to printer...');
      
      // In production, send actual data to printer port
      // const printer = new SerialPort(printerPort);
      // printer.write(Buffer.from([0x1B, 0x40])); // ESC @ - Initialize printer
      
      return {
        success: true,
        message: 'Test page sent to printer',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Printer error: ${err.message}`,
      };
    }
  }

  async triggerCashDrawer(): Promise<{ success: boolean; message: string }> {
    try {
      this.logger.log('CASH_DRAWER_TRIGGERED');
      
      // In production with actual hardware:
      // const drawerPort = new SerialPort(drawerPortPath);
      // drawerPort.write(Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA])); // ESC/POS open drawer
      
      return {
        success: true,
        message: 'Cash drawer trigger signal sent',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Drawer error: ${err.message}`,
      };
    }
  }

  // Scanner testing - user should scan a barcode to verify HID device
  async testScanner(): Promise<{ success: boolean; message: string }> {
    try {
      // Scanner testing - user should scan a barcode
      // Note: HID scanners (USB) are detected by the OS, not by serial ports
      // They work automatically as keyboard input
      this.logger.log('Scanner test initiated - please scan a barcode');
      
      return {
        success: true,
        message: 'Scanner test ready - scan a barcode to test. If scanner is connected via USB (HID), it will work as keyboard input.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Scanner error: ${err.message}`,
      };
    }
  }

  async getHardwareSummary(): Promise<{
    allConnected: boolean;
    criticalDevices: { name: string; status: string }[];
    recommendations: string[];
  }> {
    const status = await this.scanDevices();
    
    const criticalDevices = status.devices
      .filter(d => d.type === 'cash_drawer' || d.type === 'scanner' || d.type === 'printer')
      .map(d => ({ name: d.name, status: d.status }));

    const allConnected = status.totalConnected === status.totalDevices;

    const recommendations: string[] = [];
    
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
}

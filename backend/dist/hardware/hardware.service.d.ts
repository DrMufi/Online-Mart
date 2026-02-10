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
export declare class HardwareService {
    private readonly logger;
    private devices;
    private scanInterval;
    constructor();
    private initializeDevices;
    scanDevices(): Promise<HardwareStatus>;
    getDeviceStatus(deviceId: string): HardwareDevice | undefined;
    getAllDevices(): HardwareDevice[];
    triggerPrinterTest(): Promise<{
        success: boolean;
        message: string;
    }>;
    triggerCashDrawer(): Promise<{
        success: boolean;
        message: string;
    }>;
    testScanner(): Promise<{
        success: boolean;
        message: string;
    }>;
    getHardwareSummary(): Promise<{
        allConnected: boolean;
        criticalDevices: {
            name: string;
            status: string;
        }[];
        recommendations: string[];
    }>;
}

import { HardwareService } from './hardware.service';
export declare class HardwareController {
    private readonly hardwareService;
    constructor(hardwareService: HardwareService);
    getHardwareStatus(): Promise<import("./hardware.service").HardwareStatus>;
    getAllDevices(): Promise<import("./hardware.service").HardwareDevice[]>;
    getHardwareSummary(): Promise<{
        allConnected: boolean;
        criticalDevices: {
            name: string;
            status: string;
        }[];
        recommendations: string[];
    }>;
    testPrinter(): Promise<{
        success: boolean;
        message: string;
    }>;
    testScanner(): Promise<{
        success: boolean;
        message: string;
    }>;
    testDrawer(): Promise<{
        success: boolean;
        message: string;
    }>;
}

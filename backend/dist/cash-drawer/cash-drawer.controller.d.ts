import { CashDrawerService } from './cash-drawer.service';
import { OpenDrawerDto, CloseDrawerDto, WithdrawDto, DepositDto, ManagerVerifyDto } from './dto/cash-drawer.dto';
export declare class CashDrawerController {
    private readonly cashDrawerService;
    constructor(cashDrawerService: CashDrawerService);
    openDrawer(req: any, dto: OpenDrawerDto): Promise<import("./entities/cash-drawer.entity").CashDrawerSession>;
    closeDrawer(req: any, dto: CloseDrawerDto): Promise<import("./entities/cash-drawer.entity").CashDrawerSession>;
    getCurrentSession(): Promise<import("./entities/cash-drawer.entity").CashDrawerSession>;
    getBalance(): Promise<{
        balance: number;
        isOpen: boolean;
        startingAmount?: number;
        netChange?: number;
    }>;
    withdraw(req: any, dto: WithdrawDto): Promise<import("./entities/cash-drawer.entity").CashDrawerTransaction>;
    deposit(req: any, dto: DepositDto): Promise<import("./entities/cash-drawer.entity").CashDrawerTransaction>;
    getTransactions(startDate?: string, endDate?: string, limit?: string): Promise<import("./entities/cash-drawer.entity").CashDrawerTransaction[]>;
    getSessionHistory(limit?: string): Promise<import("./entities/cash-drawer.entity").CashDrawerSession[]>;
    triggerDrawer(req: any): Promise<{
        success: boolean;
        message: string;
        triggeredBy: any;
        triggeredAt: Date;
    }>;
    verifyClose(dto: ManagerVerifyDto): Promise<{
        success: boolean;
        message: string;
    }>;
}

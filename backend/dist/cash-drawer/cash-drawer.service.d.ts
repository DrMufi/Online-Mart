import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CashDrawerTransaction, CashDrawerSession } from './entities/cash-drawer.entity';
import { OpenDrawerDto, CloseDrawerDto, WithdrawDto, DepositDto } from './dto/cash-drawer.dto';
import { UsersService } from '../users/users.service';
export declare class CashDrawerService implements OnModuleInit {
    private readonly sessionRepository;
    private readonly transactionRepository;
    private readonly userService;
    private readonly logger;
    private serialPort;
    private portName;
    private baudRate;
    constructor(sessionRepository: Repository<CashDrawerSession>, transactionRepository: Repository<CashDrawerTransaction>, userService: UsersService);
    onModuleInit(): Promise<void>;
    private initializeCashDrawer;
    openDrawer(userId: string, dto: OpenDrawerDto): Promise<CashDrawerSession>;
    closeDrawer(userId: string, role: string, dto: CloseDrawerDto): Promise<CashDrawerSession>;
    private verifyManagerPin;
    managerVerifyClose(managerId: string, managerPin: string, approved: boolean, notes?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    private closeDrawerInternal;
    getCurrentSession(): Promise<CashDrawerSession | null>;
    getCurrentBalance(): Promise<{
        balance: number;
        isOpen: boolean;
        startingAmount?: number;
        netChange?: number;
    }>;
    withdraw(userId: string, dto: WithdrawDto): Promise<CashDrawerTransaction>;
    deposit(userId: string, dto: DepositDto): Promise<CashDrawerTransaction>;
    triggerDrawer(): Promise<void>;
    getTransactions(startDate?: Date, endDate?: Date, limit?: number): Promise<CashDrawerTransaction[]>;
    getSessionHistory(limit?: number): Promise<CashDrawerSession[]>;
}

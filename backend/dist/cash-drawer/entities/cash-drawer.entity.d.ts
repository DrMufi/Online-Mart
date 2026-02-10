import { User } from '../../users/entities/user.entity';
export declare enum DrawerTransactionType {
    OPEN = "open",
    SALE = "sale",
    REFUND = "refund",
    DEPOSIT = "deposit",
    WITHDRAW = "withdraw",
    CLOSE = "close"
}
export declare class CashDrawerSession {
    id: string;
    openingBalance: number;
    closingBalance: number;
    totalSales: number;
    totalRefunds: number;
    totalDeposits: number;
    totalWithdrawals: number;
    status: string;
    openedBy: User;
    openedById: string;
    closedBy: User;
    closedById: string;
    startingAmount: number;
    managerVerifiedById: string;
    managerVerifiedAt: Date;
    notes: string;
    managerVerified: boolean;
    openedAt: Date;
    closedAt: Date;
}
export declare class CashDrawerTransaction {
    id: string;
    amount: number;
    type: DrawerTransactionType;
    description: string;
    referenceId: string;
    referenceType: string;
    user: User;
    userId: string;
    session: CashDrawerSession;
    sessionId: string;
    balanceAfter: number;
    createdAt: Date;
    updatedAt: Date;
}

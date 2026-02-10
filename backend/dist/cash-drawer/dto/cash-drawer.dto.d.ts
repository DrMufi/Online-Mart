export declare class OpenDrawerDto {
    openingBalance: number;
    notes?: string;
}
export declare class CloseDrawerDto {
    closingBalance: number;
    notes?: string;
    managerId?: string;
    managerPin?: string;
}
export declare class ManagerVerifyDto {
    managerId: string;
    managerPin: string;
    approved: boolean;
    notes?: string;
}
export declare class TransactionDto {
    amount: number;
    description?: string;
    referenceId?: string;
    referenceType?: string;
}
export declare class WithdrawDto {
    amount: number;
    reason: string;
}
export declare class DepositDto {
    amount: number;
    description: string;
}

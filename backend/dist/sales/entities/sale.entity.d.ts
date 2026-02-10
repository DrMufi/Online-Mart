import { User } from '../../users/entities/user.entity';
import { SaleItem } from './sale-item.entity';
import { Counter } from '../../counter/entities/counter.entity';
export declare enum PaymentMethod {
    CASH = "cash",
    CARD = "card",
    JAZZCASH = "jazzcash",
    EASYPAISA = "easypaisa",
    MIXED = "mixed"
}
export declare enum SaleStatus {
    PENDING = "pending",
    COMPLETED = "completed",
    CANCELLED = "cancelled",
    REFUNDED = "refunded"
}
export declare enum SyncStatus {
    SYNCED = "synced",
    PENDING = "pending",
    CONFLICT = "conflict"
}
export declare class Sale {
    id: string;
    invoiceNumber: string;
    counterId: string;
    createdById: string;
    subtotal: number;
    discountAmount: number;
    discountPercent: number;
    taxAmount: number;
    totalAmount: number;
    currency: string;
    paymentMethod: string;
    status: string;
    syncStatus: string;
    idempotencyKey: string;
    offlineId: string;
    notes: string;
    customerName: string;
    customerPhone: string;
    paymentDetails: Record<string, any>;
    metadata: Record<string, any>;
    syncedAt: Date;
    createdAt: Date;
    updatedAt: Date;
    createdBy: User;
    counter: Counter;
    items: SaleItem[];
}

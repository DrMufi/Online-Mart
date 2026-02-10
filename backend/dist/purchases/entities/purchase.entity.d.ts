import { Supplier } from './supplier.entity';
import { User } from '../../users/entities/user.entity';
import { PurchaseItem } from './purchase-item.entity';
export declare enum PurchaseStatus {
    PENDING = "pending",
    RECEIVED = "received",
    CANCELLED = "cancelled"
}
export declare class Purchase {
    id: string;
    invoiceNumber: string;
    supplierId: string;
    createdById: string;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    currency: string;
    status: string;
    notes: string;
    createdAt: Date;
    updatedAt: Date;
    supplier: Supplier;
    createdBy: User;
    items: PurchaseItem[];
}

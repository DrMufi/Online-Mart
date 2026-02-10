import { PaymentMethod } from '../entities/sale.entity';
declare class SaleItemDto {
    productId: string;
    quantity: number;
    unitPrice: number;
    discountPercent?: number;
    taxRate?: number;
}
export declare class CreateSaleDto {
    counterId?: string;
    items: SaleItemDto[];
    discountPercent?: number;
    taxPercent?: number;
    paymentMethod?: PaymentMethod;
    notes?: string;
    customerName?: string;
    customerPhone?: string;
    paymentDetails?: Record<string, any>;
    idempotencyKey?: string;
}
export {};

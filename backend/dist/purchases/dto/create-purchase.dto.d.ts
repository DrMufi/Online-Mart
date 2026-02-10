declare class PurchaseItemDto {
    productId: string;
    quantity: number;
    unitCost: number;
    batchNumber?: string;
    expiryDate?: Date;
}
export declare class CreatePurchaseDto {
    supplierId: string;
    items: PurchaseItemDto[];
    taxAmount?: number;
    notes?: string;
}
export {};

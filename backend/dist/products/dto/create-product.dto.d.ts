export declare class CreateProductDto {
    sku: string;
    barcode: string;
    name: string;
    description?: string;
    category?: string;
    sellingPrice: number;
    costPrice?: number;
    currency?: string;
    unit?: string;
    reorderLevel?: number;
    reorderQuantity?: number;
    taxRate?: number;
    initialStock?: number;
}

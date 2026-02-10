import { Product } from '../../products/entities/product.entity';
export declare class Inventory {
    id: string;
    productId: string;
    quantity: number;
    reservedQuantity: number;
    lowStockThreshold: number;
    location: string;
    batchNumber: string;
    expiryDate: Date;
    createdAt: Date;
    updatedAt: Date;
    product: Product;
}

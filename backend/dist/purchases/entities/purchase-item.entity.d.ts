import { Purchase } from './purchase.entity';
import { Product } from '../../products/entities/product.entity';
export declare class PurchaseItem {
    id: string;
    purchaseId: string;
    productId: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
    batchNumber: string;
    expiryDate: Date;
    createdAt: Date;
    purchase: Purchase;
    product: Product;
}

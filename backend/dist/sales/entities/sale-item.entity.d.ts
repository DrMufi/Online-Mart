import { Sale } from './sale.entity';
import { Product } from '../../products/entities/product.entity';
export declare class SaleItem {
    id: string;
    saleId: string;
    productId: string;
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: number;
    costPrice: number;
    totalPrice: number;
    discountPercent: number;
    discountAmount: number;
    taxRate: number;
    taxAmount: number;
    netAmount: number;
    inventorySnapshot: number;
    createdAt: Date;
    sale: Sale;
    product: Product;
}

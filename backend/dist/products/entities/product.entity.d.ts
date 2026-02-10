import { SaleItem } from '../../sales/entities/sale-item.entity';
import { Inventory } from '../../inventory/entities/inventory.entity';
import { PurchaseItem } from '../../purchases/entities/purchase-item.entity';
export declare class Product {
    id: string;
    sku: string;
    barcode: string;
    name: string;
    description: string;
    category: string;
    sellingPrice: number;
    costPrice: number;
    currency: string;
    unit: string;
    reorderLevel: number;
    reorderQuantity: number;
    isActive: boolean;
    imageUrl: string;
    taxRate: number;
    createdAt: Date;
    updatedAt: Date;
    saleItems: SaleItem[];
    inventory: Inventory[];
    purchaseItems: PurchaseItem[];
}

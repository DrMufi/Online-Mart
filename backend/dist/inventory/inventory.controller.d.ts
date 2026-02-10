import { InventoryService } from './inventory.service';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
export declare class InventoryController {
    private readonly inventoryService;
    constructor(inventoryService: InventoryService);
    findAll(productId?: string): Promise<import("./entities/inventory.entity").Inventory[]>;
    getProductInventory(productId: string): Promise<number>;
    getLowStock(): Promise<any[]>;
    getTotalValue(): Promise<{
        totalValue: number;
        totalItems: number;
    }>;
    findOne(id: string): Promise<import("./entities/inventory.entity").Inventory>;
    update(id: string, updateInventoryDto: UpdateInventoryDto): Promise<import("./entities/inventory.entity").Inventory>;
    adjustStock(productId: string, adjustmentDto: StockAdjustmentDto): Promise<import("./entities/inventory.entity").Inventory>;
    updatePrice(productId: string, body: {
        costPrice?: number;
        sellingPrice?: number;
        reason?: string;
    }): Promise<import("../products/entities/product.entity").Product>;
}

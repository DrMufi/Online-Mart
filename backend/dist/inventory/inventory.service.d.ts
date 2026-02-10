import { Repository, DataSource } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { Product } from '../products/entities/product.entity';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
export declare class InventoryService {
    private readonly inventoryRepository;
    private readonly productRepository;
    private readonly dataSource;
    constructor(inventoryRepository: Repository<Inventory>, productRepository: Repository<Product>, dataSource: DataSource);
    findAll(productId?: string): Promise<Inventory[]>;
    getProductInventory(productId: string): Promise<number>;
    findById(id: string): Promise<Inventory | null>;
    update(id: string, updateInventoryDto: UpdateInventoryDto): Promise<Inventory>;
    adjustStock(productId: string, adjustmentDto: StockAdjustmentDto, manager?: any): Promise<Inventory>;
    deductStock(productId: string, quantity: number, manager?: any): Promise<void>;
    addStock(productId: string, quantity: number, manager?: any): Promise<void>;
    getLowStockProducts(): Promise<any[]>;
    getTotalInventoryValue(): Promise<{
        totalValue: number;
        totalItems: number;
    }>;
    updateProductPrice(productId: string, data: {
        costPrice?: number;
        sellingPrice?: number;
        reason?: string;
    }): Promise<Product>;
}

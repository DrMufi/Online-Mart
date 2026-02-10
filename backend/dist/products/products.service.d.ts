import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { InventoryService } from '../inventory/inventory.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UserActivityService } from '../users/user-activity.service';
export declare class ProductsService {
    private readonly productsRepository;
    private readonly inventoryService;
    private readonly userActivityService;
    constructor(productsRepository: Repository<Product>, inventoryService: InventoryService, userActivityService: UserActivityService);
    create(createProductDto: CreateProductDto): Promise<Product>;
    findAll(search?: string, category?: string): Promise<Product[]>;
    findByBarcode(barcode: string): Promise<Product | null>;
    findById(id: string): Promise<Product | null>;
    findByIds(ids: string[]): Promise<Product[]>;
    update(id: string, updateProductDto: UpdateProductDto): Promise<Product>;
    deactivate(id: string): Promise<void>;
    getCategories(): Promise<string[]>;
    getLowStockProducts(reorderLevel?: number): Promise<Product[]>;
}

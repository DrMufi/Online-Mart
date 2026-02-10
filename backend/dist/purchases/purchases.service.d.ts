import { Repository, DataSource } from 'typeorm';
import { Purchase } from './entities/purchase.entity';
import { PurchaseItem } from './entities/purchase-item.entity';
import { Supplier } from './entities/supplier.entity';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { ProductsService } from '../products/products.service';
import { InventoryService } from '../inventory/inventory.service';
export declare class PurchasesService {
    private readonly purchasesRepository;
    private readonly purchaseItemsRepository;
    private readonly suppliersRepository;
    private readonly dataSource;
    private readonly productsService;
    private readonly inventoryService;
    constructor(purchasesRepository: Repository<Purchase>, purchaseItemsRepository: Repository<PurchaseItem>, suppliersRepository: Repository<Supplier>, dataSource: DataSource, productsService: ProductsService, inventoryService: InventoryService);
    createSupplier(createSupplierDto: CreateSupplierDto): Promise<Supplier>;
    findAllSuppliers(): Promise<Supplier[]>;
    updateSupplier(id: string, updateSupplierDto: Partial<CreateSupplierDto>): Promise<Supplier>;
    createPurchase(createPurchaseDto: CreatePurchaseDto, userId: string): Promise<Purchase>;
    findAllPurchases(startDate?: Date, endDate?: Date): Promise<Purchase[]>;
    findById(id: string): Promise<Purchase | null>;
    private generateInvoiceNumber;
}

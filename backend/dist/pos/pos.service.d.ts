import { ProductsService } from '../products/products.service';
import { SalesService } from '../sales/sales.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateSaleDto } from '../sales/dto/create-sale.dto';
import { Sale } from '../sales/entities/sale.entity';
export declare class PosService {
    private readonly productsService;
    private readonly salesService;
    private readonly inventoryService;
    private readonly logger;
    constructor(productsService: ProductsService, salesService: SalesService, inventoryService: InventoryService);
    searchProducts(query: string): Promise<any[]>;
    getProductByBarcode(barcode: string): Promise<any>;
    getProductInventory(productId: string): Promise<number>;
    processSale(createSaleDto: CreateSaleDto, userId: string, offlineMode?: boolean): Promise<Sale>;
    processOfflineSale(createSaleDto: CreateSaleDto, userId: string, offlineId: string): Promise<Sale>;
    private validateSale;
    calculateTotals(items: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        discountPercent?: number;
        taxRate?: number;
    }>): Promise<any>;
}

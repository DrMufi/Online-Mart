import { PosService } from './pos.service';
import { CreateSaleDto } from '../sales/dto/create-sale.dto';
export declare class PosController {
    private readonly posService;
    constructor(posService: PosService);
    searchProducts(query?: string): Promise<any[]>;
    getProductByBarcode(barcode: string): Promise<any>;
    getProductInventory(productId: string): Promise<number>;
    calculateTotals(items: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        discountPercent?: number;
        taxRate?: number;
    }>): Promise<any>;
    processSale(createSaleDto: CreateSaleDto, req: any, offline?: boolean): Promise<import("../sales/entities/sale.entity").Sale>;
    processOfflineSale(createSaleDto: CreateSaleDto, req: any, offlineId: string): Promise<import("../sales/entities/sale.entity").Sale>;
}

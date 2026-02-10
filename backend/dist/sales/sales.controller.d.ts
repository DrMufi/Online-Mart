import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';
import { SaleStatus } from './entities/sale.entity';
export declare class SalesController {
    private readonly salesService;
    constructor(salesService: SalesService);
    create(createSaleDto: CreateSaleDto, req: any): Promise<import("./entities/sale.entity").Sale>;
    createOfflineSale(createSaleDto: CreateSaleDto, offlineId: string, req: any): Promise<import("./entities/sale.entity").Sale>;
    findAll(startDate?: Date, endDate?: Date, counterId?: string, status?: SaleStatus): Promise<import("./entities/sale.entity").Sale[]>;
    getTodaySales(req: any): Promise<any>;
    getPendingSync(): Promise<import("./entities/sale.entity").Sale[]>;
    findByInvoice(invoiceNumber: string): Promise<import("./entities/sale.entity").Sale>;
    findOne(id: string): Promise<import("./entities/sale.entity").Sale>;
    refund(id: string, refundDto: RefundSaleDto, req: any): Promise<import("./entities/sale.entity").Sale>;
    cleanupOldReceipts(days?: number): Promise<number>;
}

import { Repository } from 'typeorm';
import { Sale } from '../sales/entities/sale.entity';
import { SaleItem } from '../sales/entities/sale-item.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
export declare class ReportsService {
    private readonly salesRepository;
    private readonly saleItemsRepository;
    private readonly inventoryRepository;
    private readonly logger;
    constructor(salesRepository: Repository<Sale>, saleItemsRepository: Repository<SaleItem>, inventoryRepository: Repository<Inventory>);
    getDailySalesReport(date: Date): Promise<any>;
    getMonthlySalesReport(year: number, month: number): Promise<any>;
    getTopSellingItems(startDate: Date, endDate: Date, limit?: number): Promise<any[]>;
    getProfitReport(startDate: Date, endDate: Date): Promise<any>;
    getDashboardStats(): Promise<any>;
}

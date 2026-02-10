import { Repository } from 'typeorm';
import { Sale } from '../sales/entities/sale.entity';
export interface SyncResult {
    success: number;
    failed: number;
    conflicts: number;
    details: Array<{
        offlineId: string;
        status: 'synced' | 'failed' | 'conflict';
        message?: string;
        serverId?: string;
    }>;
}
export declare class SyncService {
    private readonly salesRepository;
    private readonly logger;
    constructor(salesRepository: Repository<Sale>);
    syncSales(sales: Array<{
        offlineId: string;
        sale: any;
    }>, userId: string): Promise<SyncResult>;
    getSyncStatus(): Promise<any>;
    resolveConflict(saleId: string, resolution: 'keep_server' | 'keep_local', localSale?: any): Promise<Sale>;
    getConflictedSales(): Promise<Sale[]>;
}

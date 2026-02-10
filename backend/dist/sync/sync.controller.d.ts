import { SyncService, SyncResult } from './sync.service';
export declare class SyncController {
    private readonly syncService;
    constructor(syncService: SyncService);
    syncSales(sales: Array<{
        offlineId: string;
        sale: any;
    }>, req: any): Promise<SyncResult>;
    getSyncStatus(): Promise<any>;
    getConflictedSales(): Promise<import("../sales/entities/sale.entity").Sale[]>;
    resolveConflict(id: string, body: {
        resolution: 'keep_server' | 'keep_local';
        localSale?: any;
    }): Promise<import("../sales/entities/sale.entity").Sale>;
}

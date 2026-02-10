import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sale, SyncStatus } from '../sales/entities/sale.entity';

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

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
  ) {}

  async syncSales(
    sales: Array<{
      offlineId: string;
      sale: any;
    }>,
    userId: string,
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: 0,
      failed: 0,
      conflicts: 0,
      details: [],
    };

    for (const { offlineId, sale } of sales) {
      try {
        // Check if already synced
        const existing = await this.salesRepository.findOne({
          where: { idempotencyKey: sale.idempotencyKey || offlineId },
        });

        if (existing) {
          result.success++;
          result.details.push({
            offlineId,
            status: 'synced',
            serverId: existing.id,
          });
          continue;
        }

        // Create sale
        const created = await this.salesRepository.save({
          ...sale,
          createdById: userId,
          syncStatus: SyncStatus.SYNCED,
          syncedAt: new Date(),
        });

        result.success++;
        result.details.push({
          offlineId,
          status: 'synced',
          serverId: created.id,
        });
      } catch (error) {
        this.logger.error(`Failed to sync sale ${offlineId}:`, error);
        result.failed++;
        result.details.push({
          offlineId,
          status: 'failed',
          message: error.message,
        });
      }
    }

    return result;
  }

  async getSyncStatus(): Promise<any> {
    const pending = await this.salesRepository.count({
      where: { syncStatus: SyncStatus.PENDING },
    });

    const synced = await this.salesRepository.count({
      where: { syncStatus: SyncStatus.SYNCED },
    });

    const conflicts = await this.salesRepository.count({
      where: { syncStatus: SyncStatus.CONFLICT },
    });

    return {
      pending,
      synced,
      conflicts,
      lastSyncAt: new Date(),
    };
  }

  async resolveConflict(saleId: string, resolution: 'keep_server' | 'keep_local', localSale?: any): Promise<Sale> {
    const sale = await this.salesRepository.findOne({
      where: { id: saleId },
    });

    if (!sale) {
      throw new Error('Sale not found');
    }

    if (resolution === 'keep_server') {
      await this.salesRepository.update(saleId, {
        syncStatus: SyncStatus.SYNCED,
        syncedAt: new Date(),
      });
    } else if (resolution === 'keep_local' && localSale) {
      // Update with local data
      await this.salesRepository.update(saleId, {
        ...localSale,
        syncStatus: SyncStatus.SYNCED,
        syncedAt: new Date(),
      });
    }

    return this.salesRepository.findOne({ where: { id: saleId } }) as Promise<Sale>;
  }

  async getConflictedSales(): Promise<Sale[]> {
    return this.salesRepository.find({
      where: { syncStatus: SyncStatus.CONFLICT },
      relations: ['items', 'createdBy'],
    });
  }
}

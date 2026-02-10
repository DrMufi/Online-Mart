"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SyncService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sale_entity_1 = require("../sales/entities/sale.entity");
let SyncService = SyncService_1 = class SyncService {
    constructor(salesRepository) {
        this.salesRepository = salesRepository;
        this.logger = new common_1.Logger(SyncService_1.name);
    }
    async syncSales(sales, userId) {
        const result = {
            success: 0,
            failed: 0,
            conflicts: 0,
            details: [],
        };
        for (const { offlineId, sale } of sales) {
            try {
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
                const created = await this.salesRepository.save({
                    ...sale,
                    createdById: userId,
                    syncStatus: sale_entity_1.SyncStatus.SYNCED,
                    syncedAt: new Date(),
                });
                result.success++;
                result.details.push({
                    offlineId,
                    status: 'synced',
                    serverId: created.id,
                });
            }
            catch (error) {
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
    async getSyncStatus() {
        const pending = await this.salesRepository.count({
            where: { syncStatus: sale_entity_1.SyncStatus.PENDING },
        });
        const synced = await this.salesRepository.count({
            where: { syncStatus: sale_entity_1.SyncStatus.SYNCED },
        });
        const conflicts = await this.salesRepository.count({
            where: { syncStatus: sale_entity_1.SyncStatus.CONFLICT },
        });
        return {
            pending,
            synced,
            conflicts,
            lastSyncAt: new Date(),
        };
    }
    async resolveConflict(saleId, resolution, localSale) {
        const sale = await this.salesRepository.findOne({
            where: { id: saleId },
        });
        if (!sale) {
            throw new Error('Sale not found');
        }
        if (resolution === 'keep_server') {
            await this.salesRepository.update(saleId, {
                syncStatus: sale_entity_1.SyncStatus.SYNCED,
                syncedAt: new Date(),
            });
        }
        else if (resolution === 'keep_local' && localSale) {
            await this.salesRepository.update(saleId, {
                ...localSale,
                syncStatus: sale_entity_1.SyncStatus.SYNCED,
                syncedAt: new Date(),
            });
        }
        return this.salesRepository.findOne({ where: { id: saleId } });
    }
    async getConflictedSales() {
        return this.salesRepository.find({
            where: { syncStatus: sale_entity_1.SyncStatus.CONFLICT },
            relations: ['items', 'createdBy'],
        });
    }
};
exports.SyncService = SyncService;
exports.SyncService = SyncService = SyncService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sale_entity_1.Sale)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], SyncService);
//# sourceMappingURL=sync.service.js.map
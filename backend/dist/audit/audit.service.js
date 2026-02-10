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
var AuditService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_activity_log_entity_1 = require("../users/entities/user-activity-log.entity");
const cache_service_1 = require("../common/cache/cache.service");
let AuditService = AuditService_1 = class AuditService {
    constructor(activityLogRepository, cacheService) {
        this.activityLogRepository = activityLogRepository;
        this.cacheService = cacheService;
        this.logger = new common_1.Logger(AuditService_1.name);
        this.AUDIT_CACHE_KEY = 'audit:recent';
        this.MAX_CACHED_ENTRIES = 1000;
    }
    async log(entry) {
        const logEntry = new user_activity_log_entity_1.UserActivityLog();
        logEntry.activityType = entry.action;
        logEntry.description = `${entry.action} on ${entry.resource}${entry.resourceId ? ` (ID: ${entry.resourceId})` : ''}`;
        logEntry.metadata = JSON.stringify(this.sanitizeData(entry.metadata || {}));
        logEntry.ipAddress = entry.ip;
        logEntry.userAgent = entry.userAgent;
        logEntry.userId = entry.userId;
        const saved = await this.activityLogRepository.save(logEntry);
        await this.updateRecentCache(saved);
        if (process.env.NODE_ENV === 'development') {
            this.logger.log(`[AUDIT] ${entry.action} ${entry.resource} ${entry.resourceId || ''} - ${entry.ip}`);
        }
        return saved;
    }
    async getRecentLogs(limit = 100) {
        const cacheKey = `${this.AUDIT_CACHE_KEY}:recent:${limit}`;
        return this.cacheService.getOrSet(cacheKey, async () => {
            return this.activityLogRepository.find({
                order: { createdAt: 'DESC' },
                take: limit,
                relations: ['user'],
            });
        }, 60);
    }
    async getLogsByUser(userId, startDate, endDate) {
        const where = { userId };
        if (startDate && endDate) {
            where.createdAt = (0, typeorm_2.Between)(startDate, endDate);
        }
        return this.activityLogRepository.find({ where, order: { createdAt: 'DESC' }, take: 1000 });
    }
    async getSecurityLogs(limit = 100) {
        const securityActions = ['LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_CHANGE', 'PASSWORD_RESET', 'ACCOUNT_LOCKED', 'ACCOUNT_UNLOCKED', 'PERMISSION_DENIED'];
        return this.activityLogRepository.createQueryBuilder('log')
            .where('log.activityType IN (:...actions)', { actions: securityActions })
            .orderBy('log.createdAt', 'DESC')
            .take(limit)
            .getMany();
    }
    async cleanupOldLogs(retentionDays = 365) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
        const result = await this.activityLogRepository.createQueryBuilder()
            .delete()
            .where('createdAt < :cutoffDate', { cutoffDate })
            .execute();
        this.logger.log(`Cleaned up ${result.affected} old audit logs`);
        return result.affected || 0;
    }
    sanitizeData(data) {
        if (!data || typeof data !== 'object')
            return {};
        const sanitized = { ...data };
        const sensitiveFields = ['password', 'token', 'accessToken', 'refreshToken', 'secret', 'authorization'];
        for (const field of sensitiveFields) {
            if (field in sanitized)
                sanitized[field] = '[REDACTED]';
        }
        return sanitized;
    }
    async updateRecentCache(log) {
        try {
            const cacheKey = `${this.AUDIT_CACHE_KEY}:recent:100`;
            const cached = await this.cacheService.get(cacheKey);
            if (cached) {
                cached.unshift(log);
                if (cached.length > this.MAX_CACHED_ENTRIES)
                    cached.pop();
                await this.cacheService.set(cacheKey, cached, 60);
            }
        }
        catch { }
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = AuditService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_activity_log_entity_1.UserActivityLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        cache_service_1.CacheService])
], AuditService);
//# sourceMappingURL=audit.service.js.map
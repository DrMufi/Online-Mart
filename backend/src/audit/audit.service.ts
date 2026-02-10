import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { UserActivityLog } from '../users/entities/user-activity-log.entity';
import { CacheService } from '../common/cache/cache.service';

export interface AuditLogEntry {
  userId?: string;
  username?: string;
  action: string;
  resource: string;
  resourceId?: string;
  method: string;
  path: string;
  ip: string;
  userAgent?: string;
  statusCode?: number;
  duration?: number;
  requestBody?: any;
  responseData?: any;
  metadata?: Record<string, any>;
  timestamp: Date;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly AUDIT_CACHE_KEY = 'audit:recent';
  private readonly MAX_CACHED_ENTRIES = 1000;

  constructor(
    @InjectRepository(UserActivityLog)
    private readonly activityLogRepository: Repository<UserActivityLog>,
    private readonly cacheService: CacheService,
  ) {}

  async log(entry: AuditLogEntry): Promise<UserActivityLog> {
    const logEntry = new UserActivityLog();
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

  async getRecentLogs(limit: number = 100): Promise<UserActivityLog[]> {
    const cacheKey = `${this.AUDIT_CACHE_KEY}:recent:${limit}`;
    return this.cacheService.getOrSet(cacheKey, async () => {
      return this.activityLogRepository.find({
        order: { createdAt: 'DESC' },
        take: limit,
        relations: ['user'],
      });
    }, 60);
  }

  async getLogsByUser(userId: string, startDate?: Date, endDate?: Date): Promise<UserActivityLog[]> {
    const where: any = { userId };
    if (startDate && endDate) {
      where.createdAt = Between(startDate, endDate);
    }
    return this.activityLogRepository.find({ where, order: { createdAt: 'DESC' }, take: 1000 });
  }

  async getSecurityLogs(limit: number = 100): Promise<UserActivityLog[]> {
    const securityActions = ['LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_CHANGE', 'PASSWORD_RESET', 'ACCOUNT_LOCKED', 'ACCOUNT_UNLOCKED', 'PERMISSION_DENIED'];
    return this.activityLogRepository.createQueryBuilder('log')
      .where('log.activityType IN (:...actions)', { actions: securityActions })
      .orderBy('log.createdAt', 'DESC')
      .take(limit)
      .getMany();
  }

  async cleanupOldLogs(retentionDays: number = 365): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    const result = await this.activityLogRepository.createQueryBuilder()
      .delete()
      .where('createdAt < :cutoffDate', { cutoffDate })
      .execute();
    this.logger.log(`Cleaned up ${result.affected} old audit logs`);
    return result.affected || 0;
  }

  private sanitizeData(data: any): any {
    if (!data || typeof data !== 'object') return {};
    const sanitized = { ...data };
    const sensitiveFields = ['password', 'token', 'accessToken', 'refreshToken', 'secret', 'authorization'];
    for (const field of sensitiveFields) {
      if (field in sanitized) sanitized[field] = '[REDACTED]';
    }
    return sanitized;
  }

  private async updateRecentCache(log: UserActivityLog): Promise<void> {
    try {
      const cacheKey = `${this.AUDIT_CACHE_KEY}:recent:100`;
      const cached = await this.cacheService.get<UserActivityLog[]>(cacheKey);
      if (cached) {
        cached.unshift(log);
        if (cached.length > this.MAX_CACHED_ENTRIES) cached.pop();
        await this.cacheService.set(cacheKey, cached, 60);
      }
    } catch {}
  }
}

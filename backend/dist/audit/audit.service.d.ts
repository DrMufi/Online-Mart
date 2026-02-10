import { Repository } from 'typeorm';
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
export declare class AuditService {
    private readonly activityLogRepository;
    private readonly cacheService;
    private readonly logger;
    private readonly AUDIT_CACHE_KEY;
    private readonly MAX_CACHED_ENTRIES;
    constructor(activityLogRepository: Repository<UserActivityLog>, cacheService: CacheService);
    log(entry: AuditLogEntry): Promise<UserActivityLog>;
    getRecentLogs(limit?: number): Promise<UserActivityLog[]>;
    getLogsByUser(userId: string, startDate?: Date, endDate?: Date): Promise<UserActivityLog[]>;
    getSecurityLogs(limit?: number): Promise<UserActivityLog[]>;
    cleanupOldLogs(retentionDays?: number): Promise<number>;
    private sanitizeData;
    private updateRecentCache;
}

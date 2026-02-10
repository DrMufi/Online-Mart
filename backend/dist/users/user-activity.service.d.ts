import { Repository } from 'typeorm';
import { UserActivityLog, ActivityType } from './entities/user-activity-log.entity';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
export declare class UserActivityService {
    private readonly activityLogRepository;
    constructor(activityLogRepository: Repository<UserActivityLog>);
    createLog(userId: string | null, createActivityLogDto: CreateActivityLogDto): Promise<UserActivityLog>;
    findAll(options?: {
        userId?: string;
        activityType?: ActivityType;
        startDate?: Date;
        endDate?: Date;
        limit?: number;
        offset?: number;
    }): Promise<{
        logs: UserActivityLog[];
        total: number;
    }>;
    findByUserId(userId: string, limit?: number, offset?: number): Promise<UserActivityLog[]>;
    findRecentActivity(limit?: number): Promise<UserActivityLog[]>;
    getActivityStats(startDate?: Date, endDate?: Date): Promise<{
        totalLogins: number;
        totalSales: number;
        totalAdjustments: number;
        recentUsers: {
            userId: string;
            count: number;
        }[];
    }>;
}

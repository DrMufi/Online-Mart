import { UserActivityService } from './user-activity.service';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { ActivityType } from './entities/user-activity-log.entity';
export declare class UserActivityController {
    private readonly activityService;
    constructor(activityService: UserActivityService);
    createLog(createActivityLogDto: CreateActivityLogDto, req: any): Promise<import("./entities/user-activity-log.entity").UserActivityLog>;
    findAll(userId?: string, activityType?: ActivityType, startDate?: string, endDate?: string, limit?: string, offset?: string): Promise<{
        logs: import("./entities/user-activity-log.entity").UserActivityLog[];
        total: number;
    }>;
    findRecent(limit?: string): Promise<import("./entities/user-activity-log.entity").UserActivityLog[]>;
    findByUser(userId: string, limit?: string, offset?: string): Promise<import("./entities/user-activity-log.entity").UserActivityLog[]>;
    getStats(startDate?: string, endDate?: string): Promise<{
        totalLogins: number;
        totalSales: number;
        totalAdjustments: number;
        recentUsers: {
            userId: string;
            count: number;
        }[];
    }>;
}

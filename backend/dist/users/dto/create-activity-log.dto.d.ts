import { ActivityType } from '../entities/user-activity-log.entity';
export declare class CreateActivityLogDto {
    activityType: ActivityType;
    description?: string;
    metadata?: string;
    ipAddress?: string;
    userAgent?: string;
}

import { User } from './user.entity';
export declare enum ActivityType {
    LOGIN = "login",
    LOGOUT = "logout",
    CREATE = "create",
    UPDATE = "update",
    DELETE = "delete",
    SALE = "sale",
    REFUND = "refund",
    INVENTORY_ADJUST = "inventory_adjust",
    PRICE_UPDATE = "price_update"
}
export declare class UserActivityLog {
    id: string;
    activityType: string;
    description: string;
    metadata: string;
    ipAddress: string;
    userAgent: string;
    createdAt: Date;
    userId: string;
    user: User;
}

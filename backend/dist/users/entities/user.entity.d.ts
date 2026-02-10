import { Sale } from '../../sales/entities/sale.entity';
export declare enum UserRole {
    ADMIN = "admin",
    MANAGER = "manager",
    CASHIER = "cashier"
}
export declare class User {
    id: string;
    username: string;
    email: string;
    password: string;
    fullName: string;
    role: string;
    isActive: boolean;
    refreshToken: string;
    lastLoginAt: Date;
    createdAt: Date;
    updatedAt: Date;
    sales: Sale[];
}

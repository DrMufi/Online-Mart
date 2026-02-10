import { UserRole } from '../entities/user.entity';
export declare class UpdateUserDto {
    username?: string;
    email?: string;
    password?: string;
    fullName?: string;
    role?: UserRole;
    isActive?: boolean;
}

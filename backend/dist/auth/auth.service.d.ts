import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { UserActivityService } from '../users/user-activity.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { User } from '../users/entities/user.entity';
export interface JwtPayload {
    sub: string;
    username: string;
    role: string;
}
export interface TokenResponse {
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
}
export declare class AuthService {
    private readonly usersService;
    private readonly userActivityService;
    private readonly jwtService;
    private readonly configService;
    constructor(usersService: UsersService, userActivityService: UserActivityService, jwtService: JwtService, configService: ConfigService);
    validateUser(username: string, password: string): Promise<User | null>;
    login(loginDto: LoginDto): Promise<TokenResponse>;
    register(registerDto: RegisterDto): Promise<TokenResponse>;
    refreshToken(refreshToken: string): Promise<TokenResponse>;
    logout(userId: string, username: string): Promise<void>;
    private generateTokens;
}

import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class CacheService implements OnModuleInit, OnModuleDestroy {
    private configService;
    private readonly logger;
    private client;
    private memoryCache;
    private useRedis;
    constructor(configService: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    private getClient;
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: any, ttlSeconds?: number): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
    getOrSet<T>(key: string, computeFn: () => Promise<T>, ttlSeconds?: number): Promise<T>;
    invalidatePattern(pattern: string): Promise<void>;
    private getFromMemory;
    private setInMemory;
    private deleteFromMemory;
    hset(key: string, field: string, value: any): Promise<void>;
    hget<T>(key: string, field: string): Promise<T | null>;
    hgetall<T>(key: string): Promise<T | null>;
    sadd(key: string, ...members: string[]): Promise<number>;
    sismember(key: string, member: string): Promise<boolean>;
}

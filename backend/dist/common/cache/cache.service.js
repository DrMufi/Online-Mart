"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var CacheService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = require("ioredis");
let CacheService = CacheService_1 = class CacheService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(CacheService_1.name);
        this.client = null;
        this.memoryCache = new Map();
        this.useRedis = false;
    }
    async onModuleInit() {
        const redisHost = this.configService.get('redis.host');
        const redisPort = this.configService.get('redis.port');
        if (redisHost && redisPort) {
            try {
                this.client = new ioredis_1.default({
                    host: redisHost,
                    port: redisPort,
                    password: this.configService.get('redis.password') || undefined,
                    db: this.configService.get('redis.db') || 0,
                    retryStrategy: (times) => {
                        if (times > 3) {
                            this.logger.warn('Redis connection failed, falling back to memory cache');
                            return null;
                        }
                        return Math.min(times * 200, 2000);
                    },
                    maxRetriesPerRequest: 3,
                });
                this.client.on('connect', () => {
                    this.logger.log('Connected to Redis');
                    this.useRedis = true;
                });
                this.client.on('error', (err) => {
                    this.logger.error(`Redis error: ${err.message}`);
                    this.useRedis = false;
                });
            }
            catch (error) {
                this.logger.warn('Redis not available, using memory cache');
                this.useRedis = false;
            }
        }
        else {
            this.logger.log('Redis not configured, using memory cache');
        }
    }
    async onModuleDestroy() {
        if (this.client) {
            await this.client.quit();
        }
    }
    getClient() {
        return this.useRedis ? this.client : null;
    }
    async get(key) {
        const client = this.getClient();
        if (client) {
            try {
                const value = await client.get(key);
                return value ? JSON.parse(value) : null;
            }
            catch (error) {
                this.logger.error(`Redis get error: ${error.message}`);
                return this.getFromMemory(key);
            }
        }
        return this.getFromMemory(key);
    }
    async set(key, value, ttlSeconds = 3600) {
        const client = this.getClient();
        if (client) {
            try {
                await client.setex(key, ttlSeconds, JSON.stringify(value));
            }
            catch (error) {
                this.logger.error(`Redis set error: ${error.message}`);
                this.setInMemory(key, value, ttlSeconds);
            }
        }
        else {
            this.setInMemory(key, value, ttlSeconds);
        }
    }
    async delete(key) {
        const client = this.getClient();
        if (client) {
            try {
                await client.del(key);
            }
            catch (error) {
                this.logger.error(`Redis delete error: ${error.message}`);
                this.deleteFromMemory(key);
            }
        }
        else {
            this.deleteFromMemory(key);
        }
    }
    async clear() {
        const client = this.getClient();
        if (client) {
            try {
                await client.flushdb();
            }
            catch (error) {
                this.logger.error(`Redis flush error: ${error.message}`);
            }
        }
        this.memoryCache.clear();
    }
    async getOrSet(key, computeFn, ttlSeconds = 3600) {
        const cached = await this.get(key);
        if (cached !== null) {
            return cached;
        }
        const value = await computeFn();
        await this.set(key, value, ttlSeconds);
        return value;
    }
    async invalidatePattern(pattern) {
        const client = this.getClient();
        if (client) {
            try {
                const keys = await client.keys(pattern);
                if (keys.length > 0) {
                    await client.del(...keys);
                }
            }
            catch (error) {
                this.logger.error(`Redis invalidate pattern error: ${error.message}`);
            }
        }
        const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
        for (const key of this.memoryCache.keys()) {
            if (regex.test(key)) {
                this.memoryCache.delete(key);
            }
        }
    }
    getFromMemory(key) {
        const item = this.memoryCache.get(key);
        if (!item) {
            return null;
        }
        if (Date.now() > item.expiresAt) {
            this.memoryCache.delete(key);
            return null;
        }
        return item.value;
    }
    setInMemory(key, value, ttlSeconds) {
        this.memoryCache.set(key, {
            value,
            expiresAt: Date.now() + ttlSeconds * 1000,
        });
    }
    deleteFromMemory(key) {
        this.memoryCache.delete(key);
    }
    async hset(key, field, value) {
        const client = this.getClient();
        if (client) {
            await client.hset(key, field, JSON.stringify(value));
        }
    }
    async hget(key, field) {
        const client = this.getClient();
        if (client) {
            const value = await client.hget(key, field);
            return value ? JSON.parse(value) : null;
        }
        return null;
    }
    async hgetall(key) {
        const client = this.getClient();
        if (client) {
            const values = await client.hgetall(key);
            if (!values || Object.keys(values).length === 0) {
                return null;
            }
            const result = {};
            for (const [field, value] of Object.entries(values)) {
                try {
                    result[field] = JSON.parse(value);
                }
                catch {
                    result[field] = value;
                }
            }
            return result;
        }
        return null;
    }
    async sadd(key, ...members) {
        const client = this.getClient();
        if (client) {
            return await client.sadd(key, ...members);
        }
        return 0;
    }
    async sismember(key, member) {
        const client = this.getClient();
        if (client) {
            const result = await client.sismember(key, member);
            return result === 1;
        }
        return false;
    }
};
exports.CacheService = CacheService;
exports.CacheService = CacheService = CacheService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CacheService);
//# sourceMappingURL=cache.service.js.map
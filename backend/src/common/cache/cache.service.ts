import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private client: Redis | null = null;
  private memoryCache: Map<string, { value: any; expiresAt: number }> = new Map();
  private useRedis: boolean = false;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const redisHost = this.configService.get('redis.host');
    const redisPort = this.configService.get('redis.port');

    if (redisHost && redisPort) {
      try {
        this.client = new Redis({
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
      } catch (error) {
        this.logger.warn('Redis not available, using memory cache');
        this.useRedis = false;
      }
    } else {
      this.logger.log('Redis not configured, using memory cache');
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
    }
  }

  private getClient(): Redis | null {
    return this.useRedis ? this.client : null;
  }

  async get<T>(key: string): Promise<T | null> {
    const client = this.getClient();
    
    if (client) {
      try {
        const value = await client.get(key);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        this.logger.error(`Redis get error: ${error.message}`);
        return this.getFromMemory<T>(key);
      }
    }
    
    return this.getFromMemory<T>(key);
  }

  async set(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    const client = this.getClient();
    
    if (client) {
      try {
        await client.setex(key, ttlSeconds, JSON.stringify(value));
      } catch (error) {
        this.logger.error(`Redis set error: ${error.message}`);
        this.setInMemory(key, value, ttlSeconds);
      }
    } else {
      this.setInMemory(key, value, ttlSeconds);
    }
  }

  async delete(key: string): Promise<void> {
    const client = this.getClient();
    
    if (client) {
      try {
        await client.del(key);
      } catch (error) {
        this.logger.error(`Redis delete error: ${error.message}`);
        this.deleteFromMemory(key);
      }
    } else {
      this.deleteFromMemory(key);
    }
  }

  async clear(): Promise<void> {
    const client = this.getClient();
    
    if (client) {
      try {
        await client.flushdb();
      } catch (error) {
        this.logger.error(`Redis flush error: ${error.message}`);
      }
    }
    
    this.memoryCache.clear();
  }

  async getOrSet<T>(
    key: string,
    computeFn: () => Promise<T>,
    ttlSeconds: number = 3600,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await computeFn();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  async invalidatePattern(pattern: string): Promise<void> {
    const client = this.getClient();
    
    if (client) {
      try {
        const keys = await client.keys(pattern);
        if (keys.length > 0) {
          await client.del(...keys);
        }
      } catch (error) {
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

  private getFromMemory<T>(key: string): T | null {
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

  private setInMemory(key: string, value: any, ttlSeconds: number): void {
    this.memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  private deleteFromMemory(key: string): void {
    this.memoryCache.delete(key);
  }

  async hset(key: string, field: string, value: any): Promise<void> {
    const client = this.getClient();
    if (client) {
      await client.hset(key, field, JSON.stringify(value));
    }
  }

  async hget<T>(key: string, field: string): Promise<T | null> {
    const client = this.getClient();
    if (client) {
      const value = await client.hget(key, field);
      return value ? JSON.parse(value) : null;
    }
    return null;
  }

  async hgetall<T>(key: string): Promise<T | null> {
    const client = this.getClient();
    if (client) {
      const values = await client.hgetall(key);
      if (!values || Object.keys(values).length === 0) {
        return null;
      }
      const result: Record<string, any> = {};
      for (const [field, value] of Object.entries(values)) {
        try {
          result[field] = JSON.parse(value);
        } catch {
          result[field] = value;
        }
      }
      return result as T;
    }
    return null;
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    const client = this.getClient();
    if (client) {
      return await client.sadd(key, ...members);
    }
    return 0;
  }

  async sismember(key: string, member: string): Promise<boolean> {
    const client = this.getClient();
    if (client) {
      const result = await client.sismember(key, member);
      return result === 1;
    }
    return false;
  }
}

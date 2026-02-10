declare const _default: () => {
    nodeEnv: string;
    port: number;
    database: {
        type: string;
        name: string;
        host: string;
        port: number;
        username: string;
        password: string;
        synchronize: boolean;
        logging: boolean;
        pool: {
            max: number;
            min: number;
            acquireTimeout: number;
            idleTimeout: number;
        };
    };
    jwt: {
        secret: string;
        refreshSecret: string;
        accessExpiration: string;
        refreshExpiration: string;
    };
    throttle: {
        ttl: number;
        limit: number;
    };
    cors: {
        origin: string[];
    };
    redis: {
        host: string;
        port: number;
        password: string;
        db: number;
    };
    backup: {
        enabled: boolean;
        cron: string;
        retentionDays: number;
        path: string;
    };
    circuitBreaker: {
        timeout: number;
        failureThreshold: number;
    };
};
export default _default;

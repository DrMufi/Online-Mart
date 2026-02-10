import * as Joi from 'joi';

export default Joi.object({
  // Server Configuration
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test', 'staging')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  
  // Database Configuration
  DB_TYPE: Joi.string().valid('sqlite', 'postgres', 'mysql').default('sqlite'),
  DB_NAME: Joi.string().default('database.sqlite'),
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().port().default(5432),
  DB_USERNAME: Joi.string().default('postgres'),
  DB_PASSWORD: Joi.string().default(''),
  
  // Database Pool Settings
  DB_POOL_MAX: Joi.number().min(1).max(100).default(20),
  DB_POOL_MIN: Joi.number().min(0).max(20).default(2),
  DB_POOL_ACQUIRE_TIMEOUT: Joi.number().default(60000),
  DB_POOL_IDLE_TIMEOUT: Joi.number().default(300000),
  
  // JWT Configuration
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRATION: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRATION: Joi.string().default('7d'),
  
  // Rate Limiting
  THROTTLE_TTL: Joi.number().default(60000),
  THROTTLE_LIMIT: Joi.number().default(100),
  THROTTLE_LIMIT_REFRESH: Joi.number().default(10),
  
  // CORS
  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),
  
  // Redis Configuration
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().min(0).max(15).default(0),
  
  // Backup Configuration
  BACKUP_ENABLED: Joi.boolean().default(true),
  BACKUP_CRON: Joi.string().default('0 2 * * *'), // Daily at 2 AM
  BACKUP_RETENTION_DAYS: Joi.number().default(30),
  BACKUP_PATH: Joi.string().default('./backups'),
  
  // Circuit Breaker
  CIRCUIT_BREAKER_TIMEOUT: Joi.number().default(30000),
  CIRCUIT_BREAKER_RESET_TIMEOUT: Joi.number().default(30000),
  CIRCUIT_BREAKER_FAILURE_THRESHOLD: Joi.number().default(5),
  
  // Logging
  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'log', 'debug', 'verbose')
    .default('log'),
});

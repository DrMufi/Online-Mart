import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';
import { PurchasesModule } from './purchases/purchases.module';
import { ReportsModule } from './reports/reports.module';
import { SyncModule } from './sync/sync.module';
import { PosModule } from './pos/pos.module';
import { CounterModule } from './counter/counter.module';
import { CashDrawerModule } from './cash-drawer/cash-drawer.module';
import { HardwareModule } from './hardware/hardware.module';
import { CacheModule } from './common/cache/cache.module';
import configuration from './config/configuration';
import validationSchema from './config/validation.schema';

// Import all entities
import { User } from './users/entities/user.entity';
import { UserActivityLog } from './users/entities/user-activity-log.entity';
import { Product } from './products/entities/product.entity';
import { Inventory } from './inventory/entities/inventory.entity';
import { Sale } from './sales/entities/sale.entity';
import { SaleItem } from './sales/entities/sale-item.entity';
import { Counter } from './counter/entities/counter.entity';
import { Supplier } from './purchases/entities/supplier.entity';
import { Purchase } from './purchases/entities/purchase.entity';
import { PurchaseItem } from './purchases/entities/purchase-item.entity';
import { CashDrawerTransaction, CashDrawerSession } from './cash-drawer/entities/cash-drawer.entity';

@Module({
  imports: [
    // Configuration with validation
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
    }),

    // Rate Limiting - Global throttling
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ([{
        ttl: configService.get('throttle.ttl') || 60000,
        limit: configService.get('throttle.limit') || 100,
      }]),
      inject: [ConfigService],
    }),

    // Database - Connection pooling optimization
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'sqlite',
        database: configService.get('database.name') || 'database.sqlite',
        entities: [User, UserActivityLog, Product, Inventory, Sale, SaleItem, Counter, Supplier, Purchase, PurchaseItem, CashDrawerTransaction, CashDrawerSession],
        synchronize: configService.get('database.synchronize') || true,
        logging: configService.get('database.logging') || false,
        // Connection pool optimization
        extra: {
          max: configService.get('database.pool.max') || 20,
          min: configService.get('database.pool.min') || 2,
          acquireTimeout: configService.get('database.pool.acquireTimeout') || 60000,
          idleTimeout: configService.get('database.pool.idleTimeout') || 300000,
        },
      }),
      inject: [ConfigService],
    }),

    // Feature modules
    AuthModule,
    UsersModule,
    ProductsModule,
    InventoryModule,
    SalesModule,
    PurchasesModule,
    ReportsModule,
    SyncModule,
    PosModule,
    CounterModule,
    CashDrawerModule,
    HardwareModule,
    CacheModule,
  ],
  providers: [
    // Global rate limiting guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Middleware configuration done in individual modules
  }
}

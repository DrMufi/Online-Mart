"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const throttler_1 = require("@nestjs/throttler");
const core_1 = require("@nestjs/core");
const auth_module_1 = require("./auth/auth.module");
const users_module_1 = require("./users/users.module");
const products_module_1 = require("./products/products.module");
const inventory_module_1 = require("./inventory/inventory.module");
const sales_module_1 = require("./sales/sales.module");
const purchases_module_1 = require("./purchases/purchases.module");
const reports_module_1 = require("./reports/reports.module");
const sync_module_1 = require("./sync/sync.module");
const pos_module_1 = require("./pos/pos.module");
const counter_module_1 = require("./counter/counter.module");
const cash_drawer_module_1 = require("./cash-drawer/cash-drawer.module");
const hardware_module_1 = require("./hardware/hardware.module");
const cache_module_1 = require("./common/cache/cache.module");
const configuration_1 = require("./config/configuration");
const validation_schema_1 = require("./config/validation.schema");
const user_entity_1 = require("./users/entities/user.entity");
const user_activity_log_entity_1 = require("./users/entities/user-activity-log.entity");
const product_entity_1 = require("./products/entities/product.entity");
const inventory_entity_1 = require("./inventory/entities/inventory.entity");
const sale_entity_1 = require("./sales/entities/sale.entity");
const sale_item_entity_1 = require("./sales/entities/sale-item.entity");
const counter_entity_1 = require("./counter/entities/counter.entity");
const supplier_entity_1 = require("./purchases/entities/supplier.entity");
const purchase_entity_1 = require("./purchases/entities/purchase.entity");
const purchase_item_entity_1 = require("./purchases/entities/purchase-item.entity");
const cash_drawer_entity_1 = require("./cash-drawer/entities/cash-drawer.entity");
let AppModule = class AppModule {
    configure(consumer) {
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                load: [configuration_1.default],
                validationSchema: validation_schema_1.default,
                validationOptions: {
                    abortEarly: true,
                },
            }),
            throttler_1.ThrottlerModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ([{
                        ttl: configService.get('throttle.ttl') || 60000,
                        limit: configService.get('throttle.limit') || 100,
                    }]),
                inject: [config_1.ConfigService],
            }),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ({
                    type: 'sqlite',
                    database: configService.get('database.name') || 'database.sqlite',
                    entities: [user_entity_1.User, user_activity_log_entity_1.UserActivityLog, product_entity_1.Product, inventory_entity_1.Inventory, sale_entity_1.Sale, sale_item_entity_1.SaleItem, counter_entity_1.Counter, supplier_entity_1.Supplier, purchase_entity_1.Purchase, purchase_item_entity_1.PurchaseItem, cash_drawer_entity_1.CashDrawerTransaction, cash_drawer_entity_1.CashDrawerSession],
                    synchronize: configService.get('database.synchronize') || true,
                    logging: configService.get('database.logging') || false,
                    extra: {
                        max: configService.get('database.pool.max') || 20,
                        min: configService.get('database.pool.min') || 2,
                        acquireTimeout: configService.get('database.pool.acquireTimeout') || 60000,
                        idleTimeout: configService.get('database.pool.idleTimeout') || 300000,
                    },
                }),
                inject: [config_1.ConfigService],
            }),
            auth_module_1.AuthModule,
            users_module_1.UsersModule,
            products_module_1.ProductsModule,
            inventory_module_1.InventoryModule,
            sales_module_1.SalesModule,
            purchases_module_1.PurchasesModule,
            reports_module_1.ReportsModule,
            sync_module_1.SyncModule,
            pos_module_1.PosModule,
            counter_module_1.CounterModule,
            cash_drawer_module_1.CashDrawerModule,
            hardware_module_1.HardwareModule,
            cache_module_1.CacheModule,
        ],
        providers: [
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map
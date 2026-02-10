"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const typeorm_1 = require("typeorm");
const bcrypt = require("bcrypt");
const user_entity_1 = require("./users/entities/user.entity");
const user_activity_log_entity_1 = require("./users/entities/user-activity-log.entity");
const counter_entity_1 = require("./counter/entities/counter.entity");
const product_entity_1 = require("./products/entities/product.entity");
const inventory_entity_1 = require("./inventory/entities/inventory.entity");
const sale_entity_1 = require("./sales/entities/sale.entity");
const sale_item_entity_1 = require("./sales/entities/sale-item.entity");
const supplier_entity_1 = require("./purchases/entities/supplier.entity");
const purchase_entity_1 = require("./purchases/entities/purchase.entity");
const purchase_item_entity_1 = require("./purchases/entities/purchase-item.entity");
async function seed() {
    const dataSource = new typeorm_1.DataSource({
        type: 'sqlite',
        database: 'database.sqlite',
        entities: [user_entity_1.User, user_activity_log_entity_1.UserActivityLog, counter_entity_1.Counter, product_entity_1.Product, inventory_entity_1.Inventory, sale_entity_1.Sale, sale_item_entity_1.SaleItem, supplier_entity_1.Supplier, purchase_entity_1.Purchase, purchase_item_entity_1.PurchaseItem],
        synchronize: true,
    });
    await dataSource.initialize();
    console.log('Database connected');
    const userRepo = dataSource.getRepository(user_entity_1.User);
    const activityRepo = dataSource.getRepository(user_activity_log_entity_1.UserActivityLog);
    const counterRepo = dataSource.getRepository(counter_entity_1.Counter);
    const existingAdmin = await userRepo.findOne({ where: { username: 'admin' } });
    if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = userRepo.create({
            username: 'admin',
            email: 'admin@alhydera.com',
            password: hashedPassword,
            fullName: 'Admin User',
            role: user_entity_1.UserRole.ADMIN,
        });
        await userRepo.save(admin);
        console.log('Admin user created: admin / admin123');
    }
    else {
        console.log('Admin user already exists');
    }
    const existingManager = await userRepo.findOne({ where: { username: 'manager' } });
    if (!existingManager) {
        const hashedPassword = await bcrypt.hash('manager123', 10);
        const manager = userRepo.create({
            username: 'manager',
            email: 'manager@alhydera.com',
            password: hashedPassword,
            fullName: 'Store Manager',
            role: user_entity_1.UserRole.MANAGER,
        });
        await userRepo.save(manager);
        console.log('Manager user created: manager / manager123');
    }
    else {
        console.log('Manager user already exists');
    }
    const existingCashier = await userRepo.findOne({ where: { username: 'cashier' } });
    if (!existingCashier) {
        const hashedPassword = await bcrypt.hash('cashier123', 10);
        const cashier = userRepo.create({
            username: 'cashier',
            email: 'cashier@alhydera.com',
            password: hashedPassword,
            fullName: 'Cashier User',
            role: user_entity_1.UserRole.CASHIER,
        });
        await userRepo.save(cashier);
        console.log('Cashier user created: cashier / cashier123');
    }
    else {
        console.log('Cashier user already exists');
    }
    const existingCounters = await counterRepo.count();
    if (existingCounters === 0) {
        const counters = [
            { name: 'Main Counter', description: 'Main POS Counter', isActive: true },
            { name: 'Counter 2', description: 'Secondary Counter', isActive: true },
            { name: 'Counter 3', description: 'Tertiary Counter', isActive: true },
        ];
        for (const counter of counters) {
            await counterRepo.save(counterRepo.create(counter));
        }
        console.log('Default counters created');
    }
    await dataSource.destroy();
    console.log('Seed completed');
}
seed().catch(console.error);
//# sourceMappingURL=seed.js.map
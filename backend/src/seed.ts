import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './users/entities/user.entity';
import { UserActivityLog } from './users/entities/user-activity-log.entity';
import { Counter } from './counter/entities/counter.entity';
import { Product } from './products/entities/product.entity';
import { Inventory } from './inventory/entities/inventory.entity';
import { Sale } from './sales/entities/sale.entity';
import { SaleItem } from './sales/entities/sale-item.entity';
import { Supplier } from './purchases/entities/supplier.entity';
import { Purchase } from './purchases/entities/purchase.entity';
import { PurchaseItem } from './purchases/entities/purchase-item.entity';

async function seed() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: 'database.sqlite',
    entities: [User, UserActivityLog, Counter, Product, Inventory, Sale, SaleItem, Supplier, Purchase, PurchaseItem],
    synchronize: true,
  });

  await dataSource.initialize();
  console.log('Database connected');

  const userRepo = dataSource.getRepository(User);
  const activityRepo = dataSource.getRepository(UserActivityLog);
  const counterRepo = dataSource.getRepository(Counter);

  // Create admin user
  const existingAdmin = await userRepo.findOne({ where: { username: 'admin' } });
  
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = userRepo.create({
      username: 'admin',
      email: 'admin@alhydera.com',
      password: hashedPassword,
      fullName: 'Admin User',
      role: UserRole.ADMIN,
    });

    await userRepo.save(admin);
    console.log('Admin user created: admin / admin123');
  } else {
    console.log('Admin user already exists');
  }

  // Create manager user
  const existingManager = await userRepo.findOne({ where: { username: 'manager' } });
  
  if (!existingManager) {
    const hashedPassword = await bcrypt.hash('manager123', 10);
    
    const manager = userRepo.create({
      username: 'manager',
      email: 'manager@alhydera.com',
      password: hashedPassword,
      fullName: 'Store Manager',
      role: UserRole.MANAGER,
    });

    await userRepo.save(manager);
    console.log('Manager user created: manager / manager123');
  } else {
    console.log('Manager user already exists');
  }

  // Create cashier user
  const existingCashier = await userRepo.findOne({ where: { username: 'cashier' } });
  
  if (!existingCashier) {
    const hashedPassword = await bcrypt.hash('cashier123', 10);
    
    const cashier = userRepo.create({
      username: 'cashier',
      email: 'cashier@alhydera.com',
      password: hashedPassword,
      fullName: 'Cashier User',
      role: UserRole.CASHIER,
    });

    await userRepo.save(cashier);
    console.log('Cashier user created: cashier / cashier123');
  } else {
    console.log('Cashier user already exists');
  }

  // Create default counters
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

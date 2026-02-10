import Dexie, { Table } from 'dexie';

// Types for offline storage
export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  description?: string;
  category?: string;
  sellingPrice: number;
  costPrice?: number;
  currency: string;
  unit?: string;
  reorderLevel: number;
  reorderQuantity: number;
  isActive: boolean;
  imageUrl?: string;
  taxRate: number;
  lastSyncedAt: Date;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
  addedAt: Date;
}

export interface OfflineSale {
  id: string;
  offlineId: string;
  cartItems: CartItem[];
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  counterId: string;
  status: 'pending' | 'synced' | 'conflict';
  syncedAt?: Date;
  retryCount: number;
  createdAt: Date;
}

export interface InventorySnapshot {
  id: string;
  productId: string;
  quantity: number;
  location?: string;
  lastUpdatedAt: Date;
}

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'admin' | 'manager' | 'cashier';
  isActive: boolean;
  lastSyncedAt: Date;
}

export interface Counter {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  lastSyncedAt: Date;
}

class POSDatabase extends Dexie {
  products!: Table<Product>;
  cartItems!: Table<CartItem>;
  offlineSales!: Table<OfflineSale>;
  inventorySnapshots!: Table<InventorySnapshot>;
  users!: Table<User>;
  counters!: Table<Counter>;

  constructor() {
    super('ALHYDERAPOS');
    
    this.version(1).stores({
      products: 'id, sku, barcode, name, category, isActive',
      cartItems: 'id, productId, addedAt',
      offlineSales: 'id, offlineId, status, createdAt',
      inventorySnapshots: 'id, productId, lastUpdatedAt',
      users: 'id, username, email, role',
      counters: 'id, name, isActive',
    });
  }
}

export const db = new POSDatabase();

// Offline storage functions
export const offlineStorage = {
  // Products
  async saveProducts(products: Product[]): Promise<void> {
    await db.products.bulkPut(products);
  },
  
  async getProducts(): Promise<Product[]> {
    return db.products.where('isActive').equals(1).toArray();
  },
  
  async getProductByBarcode(barcode: string): Promise<Product | undefined> {
    return db.products.where('barcode').equals(barcode).first();
  },
  
  async getProductById(id: string): Promise<Product | undefined> {
    return db.products.get(id);
  },
  
  // Cart
  async addToCart(item: Omit<CartItem, 'id' | 'addedAt'>): Promise<string> {
    const id = crypto.randomUUID();
    await db.cartItems.add({
      ...item,
      id,
      addedAt: new Date(),
    });
    return id;
  },
  
  async updateCartItem(id: string, updates: Partial<CartItem>): Promise<void> {
    await db.cartItems.update(id, updates);
  },
  
  async removeFromCart(id: string): Promise<void> {
    await db.cartItems.delete(id);
  },
  
  async clearCart(): Promise<void> {
    await db.cartItems.clear();
  },
  
  async getCartItems(): Promise<CartItem[]> {
    return db.cartItems.orderBy('addedAt').toArray();
  },
  
  // Offline Sales
  async saveOfflineSale(sale: Omit<OfflineSale, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID();
    await db.offlineSales.add({
      ...sale,
      id,
      createdAt: new Date(),
    });
    return id;
  },
  
  async getPendingSales(): Promise<OfflineSale[]> {
    return db.offlineSales
      .where('status')
      .equals('pending')
      .sortBy('createdAt');
  },
  
  async markSaleSynced(id: string): Promise<void> {
    await db.offlineSales.update(id, {
      status: 'synced',
      syncedAt: new Date(),
    });
  },
  
  async incrementRetryCount(id: string): Promise<void> {
    const sale = await db.offlineSales.get(id);
    if (sale) {
      await db.offlineSales.update(id, {
        retryCount: sale.retryCount + 1,
      });
    }
  },
  
  async markSaleConflict(id: string): Promise<void> {
    await db.offlineSales.update(id, {
      status: 'conflict',
    });
  },
  
  // Inventory
  async saveInventorySnapshots(snapshots: InventorySnapshot[]): Promise<void> {
    await db.inventorySnapshots.bulkPut(snapshots);
  },
  
  async getInventorySnapshot(productId: string): Promise<InventorySnapshot | undefined> {
    return db.inventorySnapshots.where('productId').equals(productId).first();
  },
  
  // Users
  async saveUsers(users: User[]): Promise<void> {
    await db.users.bulkPut(users);
  },
  
  async getUserById(id: string): Promise<User | undefined> {
    return db.users.get(id);
  },
  
  // Counters
  async saveCounters(counters: Counter[]): Promise<void> {
    await db.counters.bulkPut(counters);
  },
  
  async getCounters(): Promise<Counter[]> {
    return db.counters.where('isActive').equals(1).toArray();
  },
  
  async getCounterById(id: string): Promise<Counter | undefined> {
    return db.counters.get(id);
  },
};

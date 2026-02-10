-- PostgreSQL Initialization for AL-HYDERA GENERAL STORE
-- Database: al_hydera_pos

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
DO $$ BEGIN
    CREATE TYPE sale_status AS ENUM ('pending', 'completed', 'cancelled', 'refunded');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'card', 'jazzcash', 'easypaisa', 'mixed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE sync_status AS ENUM ('synced', 'pending', 'conflict');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'manager', 'cashier');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE purchase_status AS ENUM ('pending', 'received', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create tables
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    "fullName" VARCHAR(100) NOT NULL,
    role user_role DEFAULT 'cashier',
    "isActive" BOOLEAN DEFAULT true,
    "refreshToken" VARCHAR(255),
    "lastLoginAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    barcode VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    "sellingPrice" DECIMAL(10, 2) NOT NULL,
    "costPrice" DECIMAL(10, 2),
    currency VARCHAR(20) DEFAULT 'PKR',
    unit VARCHAR(50),
    "reorderLevel" INTEGER DEFAULT 0,
    "reorderQuantity" INTEGER DEFAULT 0,
    "isActive" BOOLEAN DEFAULT true,
    "imageUrl" VARCHAR(500),
    "taxRate" DECIMAL(5, 2) DEFAULT 0,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "productId" UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 0,
    "reservedQuantity" INTEGER DEFAULT 0,
    location VARCHAR(100),
    "batchNumber" VARCHAR(50),
    "expiryDate" DATE,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("productId", "batchNumber")
);

CREATE TABLE IF NOT EXISTS counters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(100),
    "isActive" BOOLEAN DEFAULT true,
    "currentCash" DECIMAL(12, 2) DEFAULT 0,
    "currentUserId" UUID,
    "lastSyncAt" TIMESTAMP,
    settings JSONB,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(100),
    "contactPerson" VARCHAR(50),
    "isActive" BOOLEAN DEFAULT true,
    notes TEXT,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "invoiceNumber" VARCHAR(50) UNIQUE NOT NULL,
    "supplierId" UUID NOT NULL REFERENCES suppliers(id),
    "createdById" UUID NOT NULL REFERENCES users(id),
    subtotal DECIMAL(12, 2) NOT NULL,
    "taxAmount" DECIMAL(12, 2) DEFAULT 0,
    "totalAmount" DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(20) DEFAULT 'PKR',
    status purchase_status DEFAULT 'pending',
    notes TEXT,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchase_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "purchaseId" UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    "productId" UUID NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    "unitCost" DECIMAL(10, 2) NOT NULL,
    "totalCost" DECIMAL(12, 2) NOT NULL,
    "batchNumber" VARCHAR(50),
    "expiryDate" DATE,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "invoiceNumber" VARCHAR(50) UNIQUE NOT NULL,
    "counterId" UUID NOT NULL REFERENCES counters(id),
    "createdById" UUID NOT NULL REFERENCES users(id),
    subtotal DECIMAL(12, 2) NOT NULL,
    "discountAmount" DECIMAL(12, 2) DEFAULT 0,
    "discountPercent" DECIMAL(5, 2) DEFAULT 0,
    "taxAmount" DECIMAL(12, 2) DEFAULT 0,
    "totalAmount" DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(20) DEFAULT 'PKR',
    payment_method DEFAULT 'cash',
    status sale_status DEFAULT 'completed',
    sync_status sync_status DEFAULT 'pending',
    "idempotencyKey" VARCHAR(100),
    "offlineId" VARCHAR(100),
    notes TEXT,
    "customerName" VARCHAR(100),
    "customerPhone" VARCHAR(20),
    "paymentDetails" JSONB,
    metadata JSONB,
    "syncedAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sale_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "saleId" UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    "productId" UUID NOT NULL REFERENCES products(id),
    "productName" VARCHAR(255) NOT NULL,
    "productSku" VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL,
    "unitPrice" DECIMAL(10, 2) NOT NULL,
    "costPrice" DECIMAL(10, 2) NOT NULL,
    "totalPrice" DECIMAL(12, 2) NOT NULL,
    "discountPercent" DECIMAL(5, 2) DEFAULT 0,
    "discountAmount" DECIMAL(12, 2) DEFAULT 0,
    "taxRate" DECIMAL(5, 2) DEFAULT 0,
    "taxAmount" DECIMAL(12, 2) DEFAULT 0,
    "netAmount" DECIMAL(12, 2) NOT NULL,
    "inventorySnapshot" INTEGER,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory(productId);
CREATE INDEX IF NOT EXISTS idx_sales_counter ON sales(counterId);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(createdAt);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
CREATE INDEX IF NOT EXISTS idx_sales_sync ON sales(sync_status);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(saleId);
CREATE INDEX IF NOT EXISTS idx_purchases_supplier ON purchases(supplierId);
CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase ON purchase_items(purchaseId);

-- Insert default admin user (password: admin123)
INSERT INTO users (id, username, email, password, "fullName", role)
VALUES (
    uuid_generate_v4(),
    'admin',
    'admin@alhydera.com',
    '$2b$10$rQZQzGZQzGZQzGZQzGZQz.GZQzGZQzGZQzGZQzGZQzGZQzGZQzGZ', -- admin123
    'System Administrator',
    'admin'
) ON CONFLICT (username) DO NOTHING;

-- Insert sample products
INSERT INTO products (sku, barcode, name, category, "sellingPrice", "costPrice", unit, "reorderLevel", "taxRate")
VALUES 
    ('COL001', '1234567890123', 'Colgate Toothpaste', 'Toiletries', 150.00, 100.00, 'pcs', 10, 0),
    ('SUN001', '2345678901234', 'Sunlight Detergent', 'Household', 250.00, 180.00, 'pcs', 15, 0),
    ('MIL001', '3456789012345', 'Dalda Ghee 1kg', 'Groceries', 450.00, 380.00, 'kg', 5, 0),
    ('CHA001', '4567890123456', 'Lipton Tea 250g', 'Groceries', 220.00, 170.00, 'pcs', 20, 0),
    ('RIN001', '5678901234567', 'Rin Detergent 500g', 'Household', 120.00, 85.00, 'pcs', 25, 0)
ON CONFLICT (sku) DO NOTHING;

-- Insert default counter
INSERT INTO counters (id, name, description)
VALUES (uuid_generate_v4(), 'Counter 1', 'Main POS Counter')
ON CONFLICT DO NOTHING;

-- Enable row-level security (for future use)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

COMMENT ON DATABASE al_hydera_pos IS 'AL-HYDERA GENERAL STORE - POS & Inventory Management System';

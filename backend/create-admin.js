const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const db = new sqlite3.Database('al_hydera_pos.sqlite');

async function createAdminUser() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const managerPassword = await bcrypt.hash('manager123', 10);
  const cashierPassword = await bcrypt.hash('cashier123', 10);
  
  db.serialize(() => {
    // Insert admin user with role='admin'
    db.run(`INSERT OR IGNORE INTO users (id, username, password, role, email, fullName, isActive, createdAt, updatedAt)
            VALUES (?, ?, ?, 'admin', ?, 'System Administrator', 1, datetime('now'), datetime('now'))`,
            ['550e8400-e29b-41d4-a716-446655440000', 'admin', hashedPassword, 'admin@alhydera.com'], (err) => {
      if (err) {
        console.error('Error creating admin user:', err);
      } else {
        console.log('Admin user created/verified successfully!');
      }
    });

    // Insert a manager user
    db.run(`INSERT OR IGNORE INTO users (id, username, password, role, email, fullName, isActive, createdAt, updatedAt)
            VALUES (?, ?, ?, 'manager', ?, 'Store Manager', 1, datetime('now'), datetime('now'))`,
            ['550e8400-e29b-41d4-a716-446655440001', 'manager', managerPassword, 'manager@alhydera.com'], (err) => {
      if (err) {
        console.error('Error creating manager user:', err);
      } else {
        console.log('Manager user created/verified successfully!');
      }
    });

    // Insert a cashier user
    db.run(`INSERT OR IGNORE INTO users (id, username, password, role, email, fullName, isActive, createdAt, updatedAt)
            VALUES (?, ?, ?, 'cashier', ?, 'Cashier User', 1, datetime('now'), datetime('now'))`,
            ['550e8400-e29b-41d4-a716-446655440002', 'cashier', cashierPassword, 'cashier@alhydera.com'], (err) => {
      if (err) {
        console.error('Error creating cashier user:', err);
      } else {
        console.log('Cashier user created/verified successfully!');
      }
    });

    // Verify users
    db.all('SELECT id, username, role FROM users', [], (err, rows) => {
      if (err) {
        console.error('Error fetching users:', err);
      } else {
        console.log('\nUsers in database:');
        console.table(rows);
      }
    });
  });

  db.close();
}

createAdminUser();

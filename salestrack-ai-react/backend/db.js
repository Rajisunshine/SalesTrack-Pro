const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash).split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

// Enable WAL mode for better concurrent read/write performance
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    sku TEXT,
    category TEXT DEFAULT 'General',
    price REAL NOT NULL DEFAULT 0,
    cost_price REAL NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    shop_id TEXT DEFAULT 'shop_1',
    customer_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    payment_method TEXT DEFAULT 'Cash',
    items_json TEXT NOT NULL,
    total REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    pct REAL NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    uses INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS stock_history (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    delta REAL NOT NULL,
    previous_stock REAL NOT NULL,
    new_stock REAL NOT NULL,
    user_label TEXT NOT NULL,
    time TEXT NOT NULL
  );
`);

// Seed 2 sample rows if the table is empty
const rowCount = db.prepare('SELECT COUNT(*) AS count FROM items').get().count;

if (rowCount === 0) {
  const insertSeed = db.prepare(`
    INSERT INTO items (title, sku, category, price, cost_price, stock)
    VALUES (@title, @sku, @category, @price, @cost_price, @stock)
  `);

  const seedItems = [
    {
      title: 'Aero ANC Headphones',
      sku: 'ELEC-101',
      category: 'Electronics',
      price: 15999,
      cost_price: 10500,
      stock: 24,
    },
    {
      title: 'ErgoFlow Keyboard',
      sku: 'OFF-204',
      category: 'Office',
      price: 8999,
      cost_price: 5800,
      stock: 4,
    },
  ];

  const seedTransaction = db.transaction((items) => {
    for (const item of items) {
      insertSeed.run(item);
    }
  });

  seedTransaction(seedItems);
}

// Seed default demo users if the users table is empty
const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;

if (userCount === 0) {
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES (@name, @email, @password_hash, @role)
  `);

  const demoUsers = [
    {
      name: 'Alex Rivera',
      email: 'admin@salestrack.pro',
      password_hash: hashPassword('admin123'),
      role: 'admin',
    },
    {
      name: 'Jamie Chen',
      email: 'customer@salestrack.pro',
      password_hash: hashPassword('cust123'),
      role: 'customer',
    },
  ];

  const seedUsersTx = db.transaction((users) => {
    for (const u of users) {
      insertUser.run(u);
    }
  });

  seedUsersTx(demoUsers);
}

// Seed default coupons if empty
const couponCount = db.prepare('SELECT COUNT(*) AS count FROM coupons').get().count;
if (couponCount === 0) {
  const insertCoupon = db.prepare('INSERT INTO coupons (code, pct, active, uses) VALUES (?, ?, ?, ?)');
  insertCoupon.run('SAVE10', 10, 1, 4);
  insertCoupon.run('VIP20', 20, 1, 2);
}

// Seed default orders if empty
const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
if (orderCount === 0) {
  const daysAgo = (days) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - days);
    return dt.toISOString();
  };
  const insertOrder = db.prepare(`
    INSERT INTO orders (id, shop_id, customer_name, status, payment_method, items_json, total, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedOrders = [
    ['ORD-1041', 'shop_1', 'Jamie Chen', 'Delivered', 'Cash', JSON.stringify([{ productId: 1, name: 'Aero ANC Headphones', price: 15999, qty: 2 }]), 31998, daysAgo(5)],
    ['ORD-1042', 'shop_1', 'Marcus Vance', 'Delivered', 'Cash', JSON.stringify([{ productId: 2, name: 'ErgoFlow Keyboard', price: 8999, qty: 2 }]), 17998, daysAgo(4)],
    ['ORD-1043', 'shop_1', 'Priya Nair', 'Shipped', 'Cash', JSON.stringify([{ productId: 2, name: 'ErgoFlow Keyboard', price: 8999, qty: 1 }]), 8999, daysAgo(2)],
    ['ORD-1044', 'shop_1', 'Elena Rostova', 'Processing', 'Cash', JSON.stringify([{ productId: 1, name: 'Aero ANC Headphones', price: 15999, qty: 1 }]), 15999, daysAgo(1)],
    ['ORD-1045', 'shop_1', 'Jamie Chen', 'Pending', 'Cash', JSON.stringify([{ productId: 2, name: 'ErgoFlow Keyboard', price: 8999, qty: 1 }]), 8999, daysAgo(0)],
  ];
  const seedOrdersTx = db.transaction((rows) => {
    for (const r of rows) insertOrder.run(...r);
  });
  seedOrdersTx(seedOrders);
}

module.exports = { db, hashPassword, verifyPassword };

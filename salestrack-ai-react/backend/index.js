const path = require('path');
const { spawn } = require('child_process');
const express = require('express');
const cors = require('cors');
const { db, hashPassword, verifyPassword } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const PUBLIC_DIR = path.resolve(__dirname, '..', 'frontend', 'public');

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/items', (_req, res) => {
  try {
    const items = db
      .prepare('SELECT * FROM items ORDER BY created_at DESC, id DESC')
      .all();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch items', details: err.message });
  }
});

app.post('/api/items', (req, res) => {
  const rawTitle = req.body?.title ?? req.body?.name;
  if (typeof rawTitle !== 'string' || rawTitle.trim().length === 0) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  const title = rawTitle.trim();
  const sku = typeof req.body?.sku === 'string' && req.body.sku.trim() ? req.body.sku.trim() : null;
  const category =
    typeof req.body?.category === 'string' && req.body.category.trim()
      ? req.body.category.trim()
      : 'General';
  const price = req.body?.price !== undefined ? Number(req.body.price) : 0;
  const costPrice = req.body?.cost_price !== undefined ? Number(req.body.cost_price) : 0;
  const stock = req.body?.stock !== undefined ? Number(req.body.stock) : 0;

  if (!Number.isFinite(price)) {
    return res.status(400).json({ error: 'price must be a valid number' });
  }
  if (!Number.isFinite(costPrice)) {
    return res.status(400).json({ error: 'cost_price must be a valid number' });
  }
  if (!Number.isFinite(stock)) {
    return res.status(400).json({ error: 'stock must be a valid number' });
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO items (title, sku, category, price, cost_price, stock)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(title, sku, category, price, costPrice, stock);

    const created = db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create item', details: err.message });
  }
});

app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  try {
    const result = db.prepare('DELETE FROM items WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete item', details: err.message });
  }
});

app.put('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const rawTitle = req.body?.title ?? req.body?.name ?? existing.title;
  const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : existing.title;
  const sku = req.body?.sku !== undefined ? (String(req.body.sku).trim() || null) : existing.sku;
  const category = req.body?.category !== undefined ? (String(req.body.category).trim() || 'General') : existing.category;
  const price = req.body?.price !== undefined ? Number(req.body.price) : existing.price;
  const costPrice = req.body?.cost_price !== undefined ? Number(req.body.cost_price) : existing.cost_price;
  const stock = req.body?.stock !== undefined ? Number(req.body.stock) : existing.stock;

  if (!Number.isFinite(price) || !Number.isFinite(costPrice) || !Number.isFinite(stock)) {
    return res.status(400).json({ error: 'price, cost_price, and stock must be valid numbers' });
  }

  try {
    db.prepare(
      'UPDATE items SET title = ?, sku = ?, category = ?, price = ?, cost_price = ?, stock = ? WHERE id = ?'
    ).run(title, sku, category, price, costPrice, stock, id);

    const updated = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update item', details: err.message });
  }
});

app.patch('/api/items/:id/adjust', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }
  const delta = Number(req.body?.delta);
  if (req.body?.delta === undefined || req.body?.delta === '' || !Number.isFinite(delta)) {
    return res.status(400).json({ error: 'delta must be a valid number' });
  }

  try {
    const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Item not found' });
    }
    const previousStock = Number(existing.stock) || 0;
    const nextStock = Math.round((previousStock + delta) * 10000) / 10000;
    const userLabel = typeof req.body?.user === 'string' && req.body.user.trim() ? req.body.user.trim() : 'System';

    const updateTx = db.transaction(() => {
      db.prepare('UPDATE items SET stock = ? WHERE id = ?').run(nextStock, id);
      db.prepare(
        `INSERT INTO stock_history (id, product_id, product_name, delta, previous_stock, new_stock, user_label, time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        'sh' + Date.now() + Math.floor(Math.random() * 1000),
        String(id),
        existing.title,
        delta,
        previousStock,
        nextStock,
        userLabel,
        new Date().toISOString()
      );
    });
    updateTx();

    const updated = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    res.json({ item: updated, previousStock, newStock: nextStock, delta });
  } catch (err) {
    res.status(500).json({ error: 'Failed to adjust stock', details: err.message });
  }
});

app.get('/api/stock-history', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM stock_history ORDER BY time DESC').all();
    res.json(
      rows.map((r) => ({
        id: r.id,
        productId: Number.isNaN(Number(r.product_id)) ? r.product_id : Number(r.product_id),
        productName: r.product_name,
        delta: r.delta,
        previousStock: r.previous_stock,
        newStock: r.new_stock,
        user: r.user_label,
        time: r.time,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stock history', details: err.message });
  }
});

app.get('/api/orders', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    res.json(
      rows.map((r) => ({
        id: r.id,
        shopId: r.shop_id,
        customerName: r.customer_name,
        status: r.status,
        paymentMethod: r.payment_method,
        items: JSON.parse(r.items_json || '[]'),
        total: Number(r.total) || 0,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

app.post('/api/orders', (req, res) => {
  const customerName = typeof req.body?.customerName === 'string' && req.body.customerName.trim()
    ? req.body.customerName.trim()
    : 'Guest';
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const total = Number(req.body?.total);
  if (items.length === 0 || !Number.isFinite(total)) {
    return res.status(400).json({ error: 'Order items and valid total are required' });
  }

  const count = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  const id = req.body?.id || `ORD-${1041 + count}`;
  const shopId = req.body?.shopId || 'shop_1';
  const status = req.body?.status || 'Pending';
  const paymentMethod = req.body?.paymentMethod || 'Cash';
  const createdAt = req.body?.createdAt || new Date().toISOString();

  try {
    db.prepare(
      `INSERT INTO orders (id, shop_id, customer_name, status, payment_method, items_json, total, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, shopId, customerName, status, paymentMethod, JSON.stringify(items), total, createdAt);

    res.status(201).json({ id, shopId, customerName, status, paymentMethod, items, total, createdAt });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order', details: err.message });
  }
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ id, status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status', details: err.message });
  }
});

app.get('/api/coupons', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM coupons ORDER BY code ASC').all();
    res.json(rows.map((r) => ({ code: r.code, pct: Number(r.pct), active: Boolean(r.active), uses: Number(r.uses) })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch coupons', details: err.message });
  }
});

app.post('/api/coupons', (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const pct = Number(req.body?.pct);
  if (!code || !Number.isFinite(pct) || pct <= 0 || pct > 90) {
    return res.status(400).json({ error: 'Valid coupon code and percentage (1-90) are required' });
  }

  try {
    db.prepare('INSERT OR REPLACE INTO coupons (code, pct, active, uses) VALUES (?, ?, 1, 0)').run(code, pct);
    res.status(201).json({ code, pct, active: true, uses: 0 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save coupon', details: err.message });
  }
});

app.delete('/api/coupons/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  try {
    const result = db.prepare('DELETE FROM coupons WHERE code = ?').run(code);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Coupon not found' });
    }
    res.json({ deleted: true, code });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete coupon', details: err.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role = req.body?.role === 'customer' ? 'customer' : 'admin';

  if (!name) {
    return res.status(400).json({ error: 'Full name is required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);

    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register user', details: err.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password) {
    return res.status(400).json({ error: 'Password is required.' });
  }

  try {
    const row = db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { password_hash: _ignored, ...user } = row;
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to log in', details: err.message });
  }
});

app.post('/api/visual-search', (req, res) => {
  const image = req.body?.image;
  if (!image || typeof image !== 'string') {
    return res.status(400).json({ error: 'No image provided.' });
  }

  const minScore = Number.isFinite(Number(req.body?.minScore)) ? Number(req.body.minScore) : 55;
  let products = Array.isArray(req.body?.products) ? req.body.products : [];

  if (products.length === 0) {
    const dbItems = db.prepare('SELECT * FROM items ORDER BY created_at DESC, id DESC').all();
    products = dbItems.map((item) => ({
      id: item.id,
      name: item.title,
      sku: item.sku || `SKU-${item.id}`,
      category: item.category || 'General',
      price: Number(item.price) || 0,
      costPrice: Number(item.cost_price) || 0,
      stock: Number(item.stock) || 0,
      image: '',
    }));
  }

  const py = spawn('python', [path.join(__dirname, 'visual_search_cli.py')]);
  let stdout = '';
  let stderr = '';

  py.stdout.on('data', (chunk) => {
    stdout += chunk.toString();
  });

  py.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  py.on('error', (err) => {
    res.status(500).json({ error: 'Visual Search service failed to start.', details: err.message });
  });

  py.on('close', (code) => {
    try {
      const parsed = JSON.parse(stdout || '{}');
      if (code !== 0 || parsed.error) {
        return res.status(400).json({ error: parsed.error || 'Visual search processing failed.', details: stderr || undefined });
      }
      return res.json(parsed);
    } catch {
      return res.status(500).json({
        error: 'Visual Search returned an invalid response.',
        details: stderr || stdout || 'Empty output from CV engine',
      });
    }
  });

  py.stdin.write(JSON.stringify({ image, minScore, products, publicDir: PUBLIC_DIR }));
  py.stdin.end();
});

// Ensure any unmatched /api/* route returns JSON instead of Express HTML 404
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Global JSON error handler (e.g. malformed JSON or payload too large)
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: status === 413 ? 'Uploaded image is too large (max 15 MB).' : err.message || 'Internal server error.',
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const dbFile = path.join(__dirname, 'orbital-grove.db');
const db = new Database(dbFile);

// Without this SQLite ignores the REFERENCES clauses, so deleting a user
// would leave their cart rows behind.
db.pragma('foreign_keys = ON');

db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8'));

// The five products from the Collection page. Whole cents, so the totals
// never pick up rounding errors.
const catalog = [
  {
    slug: 'meteorite-orange',
    name: 'Meteorite Orange (Single)',
    category: 'Single Specimen',
    description: '1-Count Tasting Box | 19.8 Brix',
    price_cents: 18000,
    image: 'images/meteorite-orange.svg'
  },
  {
    slug: 'cold-pressed-juice',
    name: 'Cold-Pressed Meteorite Juice',
    category: 'Cold-Pressed Juice',
    description: '750ml Glass Bottle | Unpasteurized',
    price_cents: 48000,
    image: 'images/cold-pressed-juice.svg'
  },
  {
    slug: 'collector-case',
    name: '6-Count Collector Case',
    category: 'Collector Case',
    description: '6 Meteorite Oranges | Cedar Case',
    price_cents: 85000,
    image: 'images/luxury-crate.svg'
  },
  {
    slug: 'estate-crate',
    name: '12-Count Estate Crate',
    category: 'Estate Crate',
    description: '12 Meteorite Oranges (Twin Cases)',
    price_cents: 240000,
    image: 'images/estate-crate-12.svg'
  },
  {
    slug: 'monthly-vault',
    name: 'Monthly Orbital Vault',
    category: 'Monthly Subscription',
    description: 'Monthly 12-Count Crate + 2 Bottles',
    price_cents: 380000,
    image: 'images/vault-membership.svg'
  }
];

// Runs on every start. slug is UNIQUE, so this updates instead of duplicating.
const upsertProduct = db.prepare(`
  INSERT INTO products (slug, name, category, description, price_cents, image)
  VALUES (@slug, @name, @category, @description, @price_cents, @image)
  ON CONFLICT(slug) DO UPDATE SET
    name        = excluded.name,
    category    = excluded.category,
    description = excluded.description,
    price_cents = excluded.price_cents,
    image       = excluded.image
`);

db.transaction((rows) => rows.forEach((row) => upsertProduct.run(row)))(catalog);

// ---------- users ----------

function createUser(firstName, lastName, email, password) {
  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO users (first_name, last_name, email, password_hash)
       VALUES (?, ?, ?, ?)`
    )
    .run(firstName, lastName, email, hash);
  return findUserById(result.lastInsertRowid);
}

function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function findUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

// Null for both a bad password and an unknown email, so they look the same
// from outside.
function verifyLogin(email, password) {
  const user = findUserByEmail(email);
  if (!user) {
    return null;
  }
  return bcrypt.compareSync(password, user.password_hash) ? user : null;
}

// ---------- products ----------

function allProducts() {
  return db.prepare('SELECT * FROM products ORDER BY price_cents').all();
}

function findProductBySlug(slug) {
  return db.prepare('SELECT * FROM products WHERE slug = ?').get(slug);
}

// ---------- cart ----------

function addToCart(userId, productId, quantity = 1) {
  db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id)
     DO UPDATE SET quantity = quantity + excluded.quantity`
  ).run(userId, productId, quantity);
}

function setQuantity(userId, productId, quantity) {
  if (quantity < 1) {
    return removeFromCart(userId, productId);
  }
  db.prepare(
    'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?'
  ).run(quantity, userId, productId);
}

function removeFromCart(userId, productId) {
  db.prepare(
    'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?'
  ).run(userId, productId);
}

function clearCart(userId) {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
}

function getCart(userId) {
  return db
    .prepare(
      `SELECT p.id, p.slug, p.name, p.category, p.description, p.image,
              p.price_cents, c.quantity, c.added_at,
              (c.quantity * p.price_cents) AS line_cents
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.added_at`
    )
    .all(userId);
}

// Total number of items, counting quantities, for the Crate badge in the nav.
function cartCount(userId) {
  const row = db
    .prepare(
      'SELECT COALESCE(SUM(quantity), 0) AS n FROM cart_items WHERE user_id = ?'
    )
    .get(userId);
  return row.n;
}

function cartTotalCents(userId) {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(c.quantity * p.price_cents), 0) AS total
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?`
    )
    .get(userId);
  return row.total;
}

module.exports = {
  db,
  dbFile,
  createUser,
  findUserByEmail,
  findUserById,
  verifyLogin,
  allProducts,
  findProductBySlug,
  addToCart,
  setQuantity,
  removeFromCart,
  clearCart,
  getCart,
  cartCount,
  cartTotalCents
};

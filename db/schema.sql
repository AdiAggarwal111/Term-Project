-- Orbital Grove database schema

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name    TEXT    NOT NULL,
  last_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  category    TEXT    NOT NULL,
  description TEXT    NOT NULL,
  price_cents INTEGER NOT NULL,
  image       TEXT    NOT NULL
);

-- One row per product in a user's crate. The UNIQUE pair means adding the
-- same product again bumps the quantity instead of making a second row.
CREATE TABLE IF NOT EXISTS cart_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity   INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  added_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user ON cart_items(user_id);

-- Joins the three tables so the crate can be checked from the sqlite3 shell
-- in one query.
CREATE VIEW IF NOT EXISTS cart_view AS
SELECT
  u.email                            AS email,
  p.name                             AS product,
  c.quantity                         AS qty,
  p.price_cents / 100.0              AS unit_price,
  (c.quantity * p.price_cents) / 100.0 AS line_total,
  c.added_at                         AS added_at
FROM cart_items c
JOIN users    u ON u.id = c.user_id
JOIN products p ON p.id = c.product_id
ORDER BY c.added_at;

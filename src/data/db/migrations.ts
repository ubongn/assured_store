/**
 * Versioned SQLite migrations.
 *
 * Each migration runs exactly once, in order, inside a transaction.
 * NEVER edit an applied migration — append a new one instead.
 */

export type Migration = {
  version: number;
  name: string;
  sql: string;
};

const initialSchema = `
CREATE TABLE users (
  id            TEXT PRIMARY KEY NOT NULL,
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  synced        INTEGER NOT NULL DEFAULT 0,
  deleted       INTEGER NOT NULL DEFAULT 0
);

-- Credentials are kept out of the users table so user rows stay safe to sync later.
CREATE TABLE user_credentials (
  user_id       TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
  password_hash TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE categories (
  id            TEXT PRIMARY KEY NOT NULL,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  synced        INTEGER NOT NULL DEFAULT 0,
  deleted       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id                  TEXT PRIMARY KEY NOT NULL,
  name                TEXT NOT NULL,
  barcode             TEXT UNIQUE,
  category_id         TEXT REFERENCES categories(id),
  cost_price_minor    INTEGER NOT NULL DEFAULT 0,
  selling_price_minor INTEGER NOT NULL DEFAULT 0,
  quantity            INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 0,
  unit                TEXT NOT NULL DEFAULT 'pcs',
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  synced              INTEGER NOT NULL DEFAULT 0,
  deleted             INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_products_name     ON products(name);
CREATE INDEX idx_products_category ON products(category_id);

CREATE TABLE sales (
  id                TEXT PRIMARY KEY NOT NULL,
  receipt_number    TEXT NOT NULL UNIQUE,
  subtotal_minor    INTEGER NOT NULL,
  discount_minor    INTEGER NOT NULL DEFAULT 0,
  total_minor       INTEGER NOT NULL,
  payment_method    TEXT NOT NULL CHECK (payment_method IN ('cash', 'card', 'transfer', 'other')),
  amount_paid_minor INTEGER NOT NULL,
  change_minor      INTEGER NOT NULL DEFAULT 0,
  sold_by_id        TEXT NOT NULL REFERENCES users(id),
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  synced            INTEGER NOT NULL DEFAULT 0,
  deleted           INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_sales_created_at ON sales(created_at);

CREATE TABLE sale_items (
  id                TEXT PRIMARY KEY NOT NULL,
  sale_id           TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id        TEXT NOT NULL REFERENCES products(id),
  -- Snapshots frozen at sale time; history survives product edits/deletes.
  product_name      TEXT NOT NULL,
  unit_price_minor  INTEGER NOT NULL,
  cost_price_minor  INTEGER NOT NULL,
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  line_total_minor  INTEGER NOT NULL,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  synced            INTEGER NOT NULL DEFAULT 0,
  deleted           INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_sale_items_sale    ON sale_items(sale_id);
CREATE INDEX idx_sale_items_product ON sale_items(product_id);

CREATE TABLE stock_movements (
  id         TEXT PRIMARY KEY NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id),
  delta      INTEGER NOT NULL,
  reason     TEXT NOT NULL CHECK (reason IN ('sale', 'restock', 'adjustment', 'return')),
  sale_id    TEXT REFERENCES sales(id),
  user_id    TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  synced     INTEGER NOT NULL DEFAULT 0,
  deleted    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_stock_movements_product  ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_created  ON stock_movements(created_at);

-- Key/value app settings (store name, receipt sequence counter, …).
CREATE TABLE settings (
  key        TEXT PRIMARY KEY NOT NULL,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  synced     INTEGER NOT NULL DEFAULT 0
);
`;

export const MIGRATIONS: Migration[] = [
  { version: 1, name: 'initial-schema', sql: initialSchema },
];

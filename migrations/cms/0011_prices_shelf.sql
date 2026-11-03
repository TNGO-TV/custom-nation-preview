-- Sales prices for /usa, the shop shelves and Go Custom (replaces Odoo list prices).
-- The `prices` table already exists on production; this adds the optional shop shelf.
-- The Worker adds the column itself on first use (server/catalogue-prices.ts). If it already
-- has, the ALTER below reports "duplicate column name" and can be skipped.
CREATE TABLE IF NOT EXISTS prices (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  active INTEGER DEFAULT 1 NOT NULL,
  version INTEGER DEFAULT 1 NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY NOT NULL,
  price_id TEXT NOT NULL,
  title TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  active INTEGER NOT NULL,
  version INTEGER NOT NULL,
  actor TEXT DEFAULT '' NOT NULL,
  created_at TEXT NOT NULL
);
ALTER TABLE prices ADD COLUMN shelf TEXT DEFAULT '' NOT NULL;

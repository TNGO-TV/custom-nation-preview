-- The Custom Nation store (milestone 1, 25 Nov 2026). Staff add products in Operations → Store.
-- The store starts empty. A product is a draft (active = 0) until staff publish it.
-- price_cents is the ONE sales price in ZAR cents; NULL means "Get Quote".
-- specs_json: ordered [{"label": "...", "value": "..."}]
-- featured = 1: shown in the Featured section at the top of its shelf (and of /store), in shelf order.
-- images_json: ordered [{"src": "/images/uploads/<id>.jpg", "alt": "..."}] (same-site media only)
-- Milestones 2–3 (cart, orders) reference store_products.id; they add their own tables.
CREATE TABLE IF NOT EXISTS store_products (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  shelf TEXT NOT NULL,
  price_cents INTEGER CHECK (price_cents IS NULL OR price_cents >= 0),
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  specs_json TEXT NOT NULL DEFAULT '[]',
  images_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1)),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS store_products_shelf ON store_products(shelf, sort);
CREATE INDEX IF NOT EXISTS store_products_active ON store_products(active, shelf, sort);

-- One row (id = 1): the store hero photo (a lifestyle shot, never a product photo) and intro text.
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  hero_image TEXT NOT NULL DEFAULT '',
  hero_alt TEXT NOT NULL DEFAULT '',
  intro TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT ''
);

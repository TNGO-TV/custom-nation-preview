-- Store cart persistence (6 Dec 2026). Store orders write directly into cn_orders + cn_order_items + cn_documents.

CREATE TABLE IF NOT EXISTS store_carts (
  id TEXT PRIMARY KEY NOT NULL,
  client_id TEXT,
  session_key TEXT NOT NULL UNIQUE,
  items_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(items_json)),
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS store_carts_client ON store_carts(client_id);

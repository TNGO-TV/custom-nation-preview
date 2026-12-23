-- Schema version 4 (applied by scripts/apply-d1-schema.mjs from server/db-bootstrap.ts; kept here for the record).
-- What Trigger last took of each store order, so only changes are sent (server/trigger-store.ts).
CREATE TABLE IF NOT EXISTS cn_trigger_orders (
  order_id TEXT PRIMARY KEY NOT NULL REFERENCES cn_orders(id),
  sent_body TEXT NOT NULL,
  sent_at TEXT NOT NULL
);

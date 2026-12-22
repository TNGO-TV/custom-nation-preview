-- Store stock, order checks and cancelling (22 Dec 2026). Applied by server/db-bootstrap.ts (schema version 2).
-- stock_qty NULL = not counted. needs_approval NULL = the shelf decides (src/lib/store.ts storeNeedsApproval).
ALTER TABLE store_products ADD COLUMN stock_qty INTEGER;
ALTER TABLE store_products ADD COLUMN needs_approval INTEGER;
ALTER TABLE cn_orders ADD COLUMN cancelled_at TEXT;
ALTER TABLE cn_orders ADD COLUMN cancel_reason TEXT NOT NULL DEFAULT '';

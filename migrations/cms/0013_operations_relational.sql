-- Relational Operations schema (6 Dec 2026). Additive only: leaves cn_workspace_state and cn_workspace_backup_20261014 untouched.

CREATE TABLE IF NOT EXISTS cn_clients (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_clients_email ON cn_clients(email);

CREATE TABLE IF NOT EXISTS cn_orders (
  id TEXT PRIMARY KEY NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'quote' CHECK (source IN ('quote', 'store', 'configurator', 'hotspot', 'usa', 'brand')),
  client_id TEXT REFERENCES cn_clients(id),
  client_name TEXT NOT NULL DEFAULT '',
  client_email TEXT NOT NULL DEFAULT '',
  client_phone TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'pricing', 'quoted', 'accepted', 'invoiced', 'paid', 'in_progress', 'completed', 'archived')),
  assigned_to TEXT NOT NULL DEFAULT '',
  total_cents INTEGER,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  notes TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '{}',
  terms_accepted_at TEXT,
  terms_version TEXT,
  quoted_at TEXT,
  accepted_at TEXT,
  invoiced_at TEXT,
  paid_at TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_orders_status ON cn_orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS cn_orders_client ON cn_orders(client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cn_order_items (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES cn_orders(id),
  product_id TEXT,
  kind TEXT NOT NULL DEFAULT 'component' CHECK (kind IN ('component', 'build', 'custom', 'usa')),
  title TEXT NOT NULL,
  sku TEXT NOT NULL DEFAULT '',
  spec_json TEXT NOT NULL DEFAULT '{}',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cents INTEGER,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS cn_order_items_order ON cn_order_items(order_id, sort);

CREATE TABLE IF NOT EXISTS cn_order_journeys (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT UNIQUE,
  client_id TEXT REFERENCES cn_clients(id),
  title TEXT NOT NULL DEFAULT '',
  origin_region TEXT NOT NULL DEFAULT 'usa' CHECK (origin_region IN ('usa', 'europe', 'nz', 'local')),
  current_step TEXT NOT NULL DEFAULT 'ordered' CHECK (current_step IN ('ordered', 'shipped', 'landed_ortambo', 'dealer_saps_registry', 'saps_271_issued', 'licensing', 'ready_for_collection', 'collected')),
  checks_json TEXT NOT NULL DEFAULT '[]',
  dealer_name TEXT NOT NULL DEFAULT '',
  serials TEXT NOT NULL DEFAULT '',
  travel_date TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_order_journeys_client ON cn_order_journeys(client_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS cn_documents (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT,
  client_id TEXT REFERENCES cn_clients(id),
  kind TEXT NOT NULL DEFAULT 'quote' CHECK (kind IN ('quote', 'invoice', 'delivery-note', 'saps-271', 'other', 'purchase-order', 'usa-supplier-invoice')),
  number TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  serials TEXT NOT NULL DEFAULT '',
  amount_cents INTEGER NOT NULL DEFAULT 0,
  tax_percent REAL NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'paid', 'void')),
  payload_json TEXT NOT NULL DEFAULT '{}',
  file_media_id TEXT,
  client_visible INTEGER NOT NULL DEFAULT 1 CHECK (client_visible IN (0, 1)),
  created_by TEXT NOT NULL DEFAULT '',
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_documents_client ON cn_documents(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS cn_documents_order ON cn_documents(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cn_receipts (
  id TEXT PRIMARY KEY NOT NULL,
  document_id TEXT NOT NULL REFERENCES cn_documents(id),
  order_id TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  reference TEXT NOT NULL DEFAULT '',
  recorded_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_receipts_doc ON cn_receipts(document_id);

CREATE TABLE IF NOT EXISTS cn_messages (
  id TEXT PRIMARY KEY NOT NULL,
  client_id TEXT REFERENCES cn_clients(id),
  order_id TEXT,
  direction TEXT NOT NULL DEFAULT 'inbound' CHECK (direction IN ('inbound', 'outbound')),
  channel TEXT NOT NULL DEFAULT 'portal' CHECK (channel IN ('portal', 'email', 'whatsapp', 'note')),
  sender_email TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  read_at TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_messages_client ON cn_messages(client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cn_licensing_files (
  id TEXT PRIMARY KEY NOT NULL,
  client_id TEXT NOT NULL REFERENCES cn_clients(id),
  order_id TEXT,
  category TEXT NOT NULL CHECK (category IN ('id_document', 'competency', 'proof_of_address', 'safe_photos', 'saps_271')),
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('missing', 'received', 'verified', 'purged_on_issue')),
  original_name TEXT NOT NULL DEFAULT '',
  content_type TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  key_id TEXT NOT NULL DEFAULT '',
  iv_b64 TEXT NOT NULL DEFAULT '',
  ciphertext_b64 TEXT,
  uploaded_at TEXT NOT NULL,
  verified_by TEXT,
  verified_at TEXT,
  purged_at TEXT
);
CREATE INDEX IF NOT EXISTS cn_licensing_files_client ON cn_licensing_files(client_id, category);

CREATE TABLE IF NOT EXISTS cn_outbox_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL DEFAULT '',
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed', 'blocked')),
  payload_json TEXT NOT NULL DEFAULT '{}',
  note TEXT NOT NULL DEFAULT '',
  error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cn_audit_log (
  id TEXT PRIMARY KEY NOT NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  actor_name TEXT NOT NULL DEFAULT '',
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  diff_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_audit_log_created ON cn_audit_log(created_at DESC);

CREATE TABLE IF NOT EXISTS cn_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value_json TEXT NOT NULL CHECK (json_valid(value_json)),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT ''
);

/**
 * Idempotent D1 schema bootstrapper (migrations 0012–0015 plus additive columns).
 *
 * NEVER call this from a request handler. It is ~40 D1 round trips. It runs:
 *   - once per deploy, from `.github/workflows/deploy-live.yml` → `scripts/apply-d1-schema.mjs`;
 *   - from the Cron Trigger backstop via `ensureSchemaCurrent`, which costs one SELECT when the
 *     recorded `cn_schema_version` already matches `SCHEMA_VERSION`;
 *   - from tests and explicit migration scripts.
 *
 * Bump `SCHEMA_VERSION` whenever STATEMENTS or the column lists below change.
 */

export const SCHEMA_VERSION = 6;

const bootstrapped = new WeakSet<D1Database>();

const STATEMENTS: readonly string[] = [
  // 0012 store_products + store_settings
  `CREATE TABLE IF NOT EXISTS store_products (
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
  )`,
  `CREATE INDEX IF NOT EXISTS store_products_shelf ON store_products(shelf, sort)`,
  `CREATE INDEX IF NOT EXISTS store_products_active ON store_products(active, shelf, sort)`,
  `CREATE TABLE IF NOT EXISTS store_settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    hero_image TEXT NOT NULL DEFAULT '',
    hero_alt TEXT NOT NULL DEFAULT '',
    intro TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL DEFAULT ''
  )`,

  // 0013 relational operations
  `CREATE TABLE IF NOT EXISTS cn_clients (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS cn_clients_email ON cn_clients(email)`,
  `CREATE TABLE IF NOT EXISTS cn_orders (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_orders_status ON cn_orders(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS cn_orders_client ON cn_orders(client_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS cn_order_items (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_order_items_order ON cn_order_items(order_id, sort)`,
  `CREATE TABLE IF NOT EXISTS cn_order_journeys (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_order_journeys_client ON cn_order_journeys(client_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS cn_documents (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_documents_client ON cn_documents(client_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS cn_documents_order ON cn_documents(order_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS cn_receipts (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES cn_documents(id),
    order_id TEXT,
    amount_cents INTEGER NOT NULL DEFAULT 0,
    reference TEXT NOT NULL DEFAULT '',
    recorded_by TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS cn_receipts_doc ON cn_receipts(document_id)`,
  `CREATE TABLE IF NOT EXISTS cn_messages (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_messages_client ON cn_messages(client_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS cn_licensing_files (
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
  )`,
  `CREATE INDEX IF NOT EXISTS cn_licensing_files_client ON cn_licensing_files(client_id, category)`,
  `CREATE TABLE IF NOT EXISTS cn_outbox_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL DEFAULT '',
    order_id TEXT,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed', 'blocked')),
    payload_json TEXT NOT NULL DEFAULT '{}',
    note TEXT NOT NULL DEFAULT '',
    error TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cn_audit_log (
    id TEXT PRIMARY KEY NOT NULL,
    actor_email TEXT NOT NULL DEFAULT '',
    actor_name TEXT NOT NULL DEFAULT '',
    entity_type TEXT NOT NULL DEFAULT '',
    entity_id TEXT NOT NULL DEFAULT '',
    action TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    diff_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS cn_audit_log_created ON cn_audit_log(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS cn_staff_alerts (
    id TEXT PRIMARY KEY NOT NULL,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    text_body TEXT NOT NULL DEFAULT '',
    html_body TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'resent', 'retry', 'failed')),
    message_id TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0,
    refused_at TEXT,
    error TEXT NOT NULL DEFAULT '',
    next_attempt_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS cn_staff_alerts_status ON cn_staff_alerts(status, next_attempt_at)`,
  `CREATE INDEX IF NOT EXISTS cn_staff_alerts_message ON cn_staff_alerts(message_id)`,
  `CREATE TABLE IF NOT EXISTS cn_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL CHECK (json_valid(value_json)),
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL DEFAULT ''
  )`,

  // 0014 store_carts
  `CREATE TABLE IF NOT EXISTS store_carts (
    id TEXT PRIMARY KEY NOT NULL,
    client_id TEXT,
    session_key TEXT NOT NULL UNIQUE,
    items_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(items_json)),
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS store_carts_client ON store_carts(client_id)`,

  // 0015 cms_v2 + tngo
  `CREATE TABLE IF NOT EXISTS cms_documents (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('homepage', 'brand', 'go-custom', 'special', 'hotspot-banner', 'news', 'usa', 'page', 'tngo-video')),
    slug TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
    draft_json TEXT NOT NULL CHECK (json_valid(draft_json)),
    published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
    scheduled_at TEXT,
    source TEXT NOT NULL DEFAULT 'cms' CHECK (source IN ('cms', 'notion', 'seed')),
    cms_edited INTEGER NOT NULL DEFAULT 0 CHECK (cms_edited IN (0, 1)),
    revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
    published_revision INTEGER,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL DEFAULT '',
    published_at TEXT,
    archived_at TEXT,
    UNIQUE(kind, slug)
  )`,
  `CREATE INDEX IF NOT EXISTS cms_documents_kind_status ON cms_documents(kind, status)`,
  `CREATE INDEX IF NOT EXISTS cms_documents_scheduled ON cms_documents(status, scheduled_at)`,
  `CREATE TABLE IF NOT EXISTS cms_revisions (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES cms_documents(id),
    revision INTEGER NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('save', 'publish', 'schedule', 'unpublish', 'archive', 'restore', 'rollback', 'import')),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    actor_email TEXT NOT NULL DEFAULT '',
    actor_name TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS cms_revisions_doc ON cms_revisions(document_id, revision DESC)`,
  `CREATE TABLE IF NOT EXISTS cms_media_usage (
    media_src TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    slot TEXT NOT NULL DEFAULT 'general',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (media_src, entity_type, entity_id, slot)
  )`,
  `CREATE INDEX IF NOT EXISTS cms_media_usage_src ON cms_media_usage(media_src)`,

  // Ensure cn_media & cn_general_enquiries exist in dev/test DBs too
  `CREATE TABLE IF NOT EXISTS cn_media (
    id TEXT PRIMARY KEY,
    content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
    data_base64 TEXT NOT NULL,
    size INTEGER NOT NULL,
    width INTEGER,
    height INTEGER,
    original_name TEXT,
    uploaded_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cn_general_enquiries (
    id TEXT PRIMARY KEY,
    fingerprint TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
    revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    consent_at INTEGER NOT NULL
  )`,
  // What Trigger last took of each store order (server/trigger-store.ts).
  `CREATE TABLE IF NOT EXISTS cn_trigger_orders (
    order_id TEXT PRIMARY KEY NOT NULL REFERENCES cn_orders(id),
    sent_body TEXT NOT NULL,
    sent_at TEXT NOT NULL
  )`,
];

async function ensureColumns(db: D1Database, table: string, additions: Array<[string, string]>) {
  const info = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
  const existing = new Set((info.results ?? []).map((col) => col.name));
  for (const [col, definition] of additions) {
    if (!existing.has(col)) {
      await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`).run();
    }
  }
}

export async function ensureRelationalSchema(db: D1Database): Promise<void> {
  if (bootstrapped.has(db)) return;
  for (const sql of STATEMENTS) {
    await db.prepare(sql).run();
  }
  await ensureColumns(db, "store_products", [
    ["featured", "INTEGER NOT NULL DEFAULT 0"],
    ["archived_at", "TEXT"],
    // NULL = not counted (made to order). A number is the most the store will sell.
    ["stock_qty", "INTEGER"],
    // NULL = the shelf decides (src/lib/store.ts storeNeedsApproval).
    ["needs_approval", "INTEGER"],
    // Choices, versions and extras (src/lib/store-choices.ts StoreOptions). NULL = none.
    ["options_json", "TEXT"],
  ]);
  // 1 = the words on the hero stand on the right side of the photo.
  await ensureColumns(db, "store_settings", [["hero_right", "INTEGER NOT NULL DEFAULT 0"]]);
  await ensureColumns(db, "cn_orders", [
    ["cancelled_at", "TEXT"],
    ["cancel_reason", "TEXT NOT NULL DEFAULT ''"],
  ]);
  await ensureColumns(db, "cn_general_enquiries", [
    ["assigned_to", "TEXT NOT NULL DEFAULT ''"],
    ["archived_at", "TEXT"],
    ["staff_reply_note", "TEXT NOT NULL DEFAULT ''"],
  ]);
  await ensureColumns(db, "cn_media", [
    ["alt_text", "TEXT NOT NULL DEFAULT ''"],
    ["category", "TEXT NOT NULL DEFAULT 'lifestyle'"],
    ["has_white_bg", "INTEGER NOT NULL DEFAULT 0"],
    ["drive_file_id", "TEXT"],
    ["archived_at", "TEXT"],
  ]);
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS cn_schema_version (
      id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
      version INTEGER NOT NULL,
      applied_at TEXT NOT NULL
    )`,
  ).run();
  await db
    .prepare(
      `INSERT INTO cn_schema_version (id, version, applied_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET version = excluded.version, applied_at = excluded.applied_at`,
    )
    .bind(SCHEMA_VERSION, new Date().toISOString())
    .run();
  bootstrapped.add(db);
}

/** The schema version recorded in D1, or 0 when it has never been applied. One SELECT. */
export async function readSchemaVersion(db: D1Database): Promise<number> {
  try {
    const row = await db.prepare("SELECT version FROM cn_schema_version WHERE id = 1").first<{ version: number }>();
    return Number(row?.version ?? 0);
  } catch {
    return 0;
  }
}

/**
 * Apply the schema only when the recorded version is behind. One SELECT when current.
 * For the deploy step and the Cron Trigger only, never for a visitor's request.
 */
export async function ensureSchemaCurrent(db: D1Database): Promise<boolean> {
  if ((await readSchemaVersion(db)) >= SCHEMA_VERSION) return false;
  await ensureRelationalSchema(db);
  return true;
}

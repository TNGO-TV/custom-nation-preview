/**
 * Test double for a Cloudflare D1 binding backed by node:sqlite (in memory).
 * Supports prepare().bind().first()/all()/run() and batch(), with D1-style results.
 */
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";

function wrap(db, sql, args = []) {
  const statement = () => db.prepare(sql);
  const run = () => {
    const info = statement().run(...args);
    return { success: true, meta: { changes: Number(info.changes || 0), last_row_id: Number(info.lastInsertRowid || 0) } };
  };
  return {
    bind: (...values) => wrap(db, sql, values.map((value) => (value === undefined ? null : typeof value === "boolean" ? Number(value) : value))),
    async first(column) {
      const row = statement().get(...args);
      if (!row) return null;
      const plain = { ...row };
      return column ? plain[column] : plain;
    },
    async all() {
      return { success: true, results: statement().all(...args).map((row) => ({ ...row })) };
    },
    async run() {
      return run();
    },
    _run: run,
  };
}

export function sqliteD1(filename = ":memory:") {
  const db = new DatabaseSync(filename);
  return {
    raw: db,
    prepare: (sql) => wrap(db, sql),
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement._run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    async exec(sql) {
      db.exec(sql);
    },
  };
}

/** A D1 double with the workspace and client-auth migrations applied. */
export async function workspaceD1() {
  const d1 = sqliteD1();
  for (const file of ["../migrations/cms/0002_workspace.sql", "../migrations/cms/0005_client_auth.sql", "../migrations/cms/0009_wa_quote_ready_sent.sql"]) {
    d1.raw.exec(await readFile(new URL(file, import.meta.url), "utf8"));
  }
  return d1;
}

export function workspaceSnapshot(d1) {
  const row = d1.raw.prepare("SELECT payload, revision FROM cn_workspace_state WHERE id = 1").get();
  return row ? { ...JSON.parse(row.payload), __revision: row.revision } : null;
}

/** A D1 double with the media and store migrations applied (store tests, Vite dev mirror). */
export async function storeD1(filename = ":memory:") {
  const d1 = sqliteD1(filename);
  for (const file of ["../migrations/cms/0006_media.sql", "../migrations/cms/0012_store_products.sql"]) {
    d1.raw.exec(await readFile(new URL(file, import.meta.url), "utf8"));
  }
  // A dev database made before the featured column existed (migration 0012 is not on live D1 yet).
  const cols = d1.raw.prepare("PRAGMA table_info(store_products)").all();
  if (!cols.some((col) => col.name === "featured")) {
    d1.raw.exec("ALTER TABLE store_products ADD COLUMN featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1))");
  }
  for (const name of ["stock_qty", "needs_approval"]) {
    if (!cols.some((col) => col.name === name)) d1.raw.exec(`ALTER TABLE store_products ADD COLUMN ${name} INTEGER`);
  }
  if (!cols.some((col) => col.name === "options_json")) d1.raw.exec("ALTER TABLE store_products ADD COLUMN options_json TEXT");
  if (!d1.raw.prepare("PRAGMA table_info(store_settings)").all().some((col) => col.name === "hero_right")) d1.raw.exec("ALTER TABLE store_settings ADD COLUMN hero_right INTEGER NOT NULL DEFAULT 0");
  return d1;
}

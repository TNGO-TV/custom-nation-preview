/**
 * Custom Nation sales prices in D1 (`prices` table). Staff keep them in Operations → Prices.
 * id = product code (internal reference), title = product name, amount_cents = ZAR sales price
 * in cents, shelf = optional shop shelf (actions, barrels, …). Every change is versioned in
 * `price_history`. Sales prices only: never a cost, never a formula.
 */
import { SHELF_KINDS } from "../src/lib/usa-live-prices.mjs";

export type PriceRow = {
  id: string;
  title: string;
  amount_cents: number;
  active: number;
  version: number;
  shelf: string;
  updated_at: string;
};

let ready: Promise<void> | null = null;

async function prepareTables(db: D1Database) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS prices (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, amount_cents INTEGER NOT NULL, active INTEGER DEFAULT 1 NOT NULL, version INTEGER DEFAULT 1 NOT NULL, updated_at TEXT NOT NULL, shelf TEXT DEFAULT '' NOT NULL)",
    )
    .run();
  const columns = await db.prepare("PRAGMA table_info(prices)").all<{ name: string }>();
  if (!(columns.results || []).some((column) => column.name === "shelf")) {
    try {
      await db.prepare("ALTER TABLE prices ADD COLUMN shelf TEXT DEFAULT '' NOT NULL").run();
    } catch {
      /* Another request added it first. */
    }
  }
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS price_history (id TEXT PRIMARY KEY NOT NULL, price_id TEXT NOT NULL, title TEXT NOT NULL, amount_cents INTEGER NOT NULL, active INTEGER NOT NULL, version INTEGER NOT NULL, actor TEXT DEFAULT '' NOT NULL, created_at TEXT NOT NULL)",
    )
    .run();
}

/** Create the tables (and the shelf column) once per isolate. Matches migrations/cms/0011_prices_shelf.sql. */
export function ensurePriceTables(db: D1Database): Promise<void> {
  if (!ready) {
    ready = prepareTables(db).catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/** Tests use a fresh database per case. */
export function resetPriceTablesForTests() {
  ready = null;
}

function rowOf(raw: Record<string, unknown>): PriceRow {
  return {
    id: String(raw.id || ""),
    title: String(raw.title || ""),
    amount_cents: Math.max(0, Math.round(Number(raw.amount_cents) || 0)),
    active: Number(raw.active) ? 1 : 0,
    version: Math.max(1, Math.round(Number(raw.version) || 1)),
    shelf: String(raw.shelf || ""),
    updated_at: String(raw.updated_at || ""),
  };
}

export async function listPrices(db: D1Database, { activeOnly = true } = {}): Promise<PriceRow[]> {
  await ensurePriceTables(db);
  const sql = activeOnly ? "SELECT * FROM prices WHERE active = 1 ORDER BY title" : "SELECT * FROM prices ORDER BY active DESC, title";
  const result = await db.prepare(sql).all<Record<string, unknown>>();
  return (result.results || []).map(rowOf).filter((row) => row.id && row.title);
}

/**
 * Active rows in the shape the public price shapers read (name, default_code, list_price in rand,
 * company 2, sellable). The shelf rides as a category label so shelfKindForCategory places it.
 */
export function priceRowsForShapers(rows: readonly PriceRow[]) {
  return rows
    .filter((row) => row.active && row.amount_cents > 0)
    .map((row) => ({
      name: row.title,
      default_code: row.id,
      list_price: row.amount_cents / 100,
      company_id: 2,
      sale_ok: true,
      categ_id: row.shelf ? [0, row.shelf.replace(/-/g, " ")] : false,
      public_categ_ids: [],
    }));
}

export class PriceInputError extends Error {}

const clean = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max + 1);

export type PriceInput = { code: unknown; name?: unknown; amountCents?: unknown; amountZar?: unknown; shelf?: unknown; active?: unknown };

/** Insert or update one price and write a history row with the new version. */
export async function savePrice(db: D1Database, input: PriceInput, actor: string): Promise<PriceRow> {
  await ensurePriceTables(db);
  const code = clean(input.code, 80);
  if (!code || code.length > 80 || /[\r\n]/.test(code)) throw new PriceInputError("Enter a product code (up to 80 characters).");
  const prior = await db.prepare("SELECT * FROM prices WHERE id = ?").bind(code).first<Record<string, unknown>>();
  const before = prior ? rowOf(prior) : null;
  const name = input.name === undefined && before ? before.title : clean(input.name, 180);
  if (!name || name.length > 180 || /[\r\n]/.test(name)) throw new PriceInputError("Enter a product name (up to 180 characters).");
  let cents: number;
  if (input.amountCents !== undefined) cents = Number(input.amountCents);
  else if (input.amountZar !== undefined) cents = Math.round(Number(input.amountZar) * 100);
  else if (before) cents = before.amount_cents;
  else throw new PriceInputError("Enter the sales price in rand.");
  if (!Number.isFinite(cents) || cents < 0 || cents > 100_000_000_00) throw new PriceInputError("Enter a sales price between R0 and R100 million.");
  cents = Math.round(cents);
  const shelf = input.shelf === undefined && before ? before.shelf : clean(input.shelf, 40);
  if (shelf && !(SHELF_KINDS as readonly string[]).includes(shelf)) throw new PriceInputError("Unknown shelf.");
  const active = input.active === undefined ? (before ? before.active : 1) : input.active === false || input.active === 0 ? 0 : 1;
  const version = before ? before.version + 1 : 1;
  const now = new Date().toISOString();
  if (before) {
    await db
      .prepare("UPDATE prices SET title = ?, amount_cents = ?, active = ?, version = ?, shelf = ?, updated_at = ? WHERE id = ?")
      .bind(name, cents, active, version, shelf, now, code)
      .run();
  } else {
    await db
      .prepare("INSERT INTO prices (id, title, amount_cents, active, version, shelf, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(code, name, cents, active, version, shelf, now)
      .run();
  }
  try {
    await db
      .prepare("INSERT INTO price_history (id, price_id, title, amount_cents, active, version, actor, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), code, name, cents, active, version, actor.slice(0, 200), now)
      .run();
  } catch {
    console.error("[prices] history row skipped");
  }
  return { id: code, title: name, amount_cents: cents, active, version, shelf, updated_at: now };
}

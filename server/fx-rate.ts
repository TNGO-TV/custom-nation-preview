/**
 * Live USD→ZAR for the landed-cost card. ECB reference rate via frankfurter.app
 * (no key, no account). Cached in D1 for a day; the static card value is the fallback.
 * The rate itself is never returned to the public — only the rounded total is.
 */

const FX_SOURCE = "https://api.frankfurter.app/latest?from=USD&to=ZAR";
const FRESH_MS = 24 * 60 * 60 * 1000;

type FxRow = { rate: number; fetched_at: string; source: string };

let tableReady = false;

async function ensureTable(db: D1Database) {
  if (tableReady) return;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS cn_fx_rates (pair TEXT PRIMARY KEY, rate REAL NOT NULL, fetched_at TEXT NOT NULL, source TEXT NOT NULL)",
    )
    .run();
  tableReady = true;
}

async function readCached(db: D1Database): Promise<FxRow | null> {
  const row = await db
    .prepare("SELECT rate, fetched_at, source FROM cn_fx_rates WHERE pair = 'USDZAR'")
    .first<FxRow>();
  return row && Number.isFinite(row.rate) && row.rate > 0 ? row : null;
}

async function fetchLive(): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(FX_SOURCE, { signal: controller.signal, headers: { accept: "application/json" } });
    if (!response.ok) return null;
    const body = (await response.json()) as { rates?: { ZAR?: number } };
    const rate = Number(body?.rates?.ZAR);
    return Number.isFinite(rate) && rate > 1 && rate < 100 ? rate : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Returns the USD→ZAR rate to use and where it came from.
 * Order: fresh cache → live fetch (then cache) → stale cache → static card.
 */
export async function usdZarRate(
  db: D1Database,
  fallback: number,
): Promise<{ rate: number; source: "live" | "cached" | "stale" | "card"; asOf: string | null }> {
  try {
    await ensureTable(db);
    const cached = await readCached(db);
    if (cached && Date.now() - Date.parse(cached.fetched_at) < FRESH_MS) {
      return { rate: cached.rate, source: "cached", asOf: cached.fetched_at };
    }
    const live = await fetchLive();
    if (live) {
      const now = new Date().toISOString();
      await db
        .prepare(
          "INSERT INTO cn_fx_rates (pair, rate, fetched_at, source) VALUES ('USDZAR', ?, ?, 'ecb') ON CONFLICT(pair) DO UPDATE SET rate = excluded.rate, fetched_at = excluded.fetched_at, source = excluded.source",
        )
        .bind(live, now)
        .run();
      return { rate: live, source: "live", asOf: now };
    }
    if (cached) return { rate: cached.rate, source: "stale", asOf: cached.fetched_at };
  } catch (error) {
    console.error("[fx] rate lookup failed", error instanceof Error ? error.message : error);
  }
  return { rate: fallback, source: "card", asOf: null };
}

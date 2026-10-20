-- Live exchange rate cache (19 Oct 2026). One row per pair; refreshed daily by the Worker.
CREATE TABLE IF NOT EXISTS cn_fx_rates (
  pair TEXT PRIMARY KEY,
  rate REAL NOT NULL,
  fetched_at TEXT NOT NULL,
  source TEXT NOT NULL
);

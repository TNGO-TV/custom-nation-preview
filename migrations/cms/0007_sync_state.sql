-- Background job bookkeeping (12 Oct 2026). One row per job; first used by the Notion → News importer.
CREATE TABLE IF NOT EXISTS cn_sync_state (
  name TEXT PRIMARY KEY,
  last_started_at TEXT,
  last_finished_at TEXT,
  last_result TEXT
);

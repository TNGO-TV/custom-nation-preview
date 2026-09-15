CREATE TABLE IF NOT EXISTS cn_workspace_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO cn_workspace_state (id, payload, updated_at)
VALUES (
  1,
  '{"clients":[],"journeys":[],"quoteRequests":[],"documents":[],"receipts":[],"messages":[],"outbox":[],"updates":[],"paperwork":[],"audit":[]}',
  datetime('now')
);

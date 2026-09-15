CREATE TABLE IF NOT EXISTS cn_qbo_tokens (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  realm_id TEXT NOT NULL DEFAULT '',
  access_token TEXT NOT NULL DEFAULT '',
  refresh_token TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO cn_qbo_tokens (id, realm_id, access_token, refresh_token, expires_at, updated_at)
VALUES (1, '', '', '', '', datetime('now'));

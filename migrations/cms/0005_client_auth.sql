-- Client sign-in moves out of the shared cn_workspace_state row (11 Oct 2026).
-- Sessions and one-time codes live in their own tables; only hashes are stored.

CREATE TABLE IF NOT EXISTS cn_client_sessions (
  token_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_client_sessions_client ON cn_client_sessions(client_id);
CREATE INDEX IF NOT EXISTS cn_client_sessions_expiry ON cn_client_sessions(expires_at);

-- One live code per email address. pending_json holds registration details that
-- are only applied to the client record after the email owner enters the code.
CREATE TABLE IF NOT EXISTS cn_client_codes (
  email TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  pending_json TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

-- Hashed per-IP / per-email buckets for sign-in, newsletter and portal writes. No raw IPs.
CREATE TABLE IF NOT EXISTS cn_auth_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Optimistic concurrency for the shared workspace row: every save must name the
-- revision it read, so two simultaneous writers can no longer silently overwrite each other.
ALTER TABLE cn_workspace_state ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;

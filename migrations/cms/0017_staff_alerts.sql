-- Schema version 3 (applied by scripts/apply-d1-schema.mjs from server/db-bootstrap.ts; kept here for the record).
-- One row per staff alert and recipient, so an alert the mail host refuses later can be sent again.
CREATE TABLE IF NOT EXISTS cn_staff_alerts (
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
);
CREATE INDEX IF NOT EXISTS cn_staff_alerts_status ON cn_staff_alerts(status, next_attempt_at);
CREATE INDEX IF NOT EXISTS cn_staff_alerts_message ON cn_staff_alerts(message_id);

-- Newsletter sign-ups from the website (replaces the old Odoo mailing list).
-- The Worker also creates this table on first use, so applying this file is optional.
CREATE TABLE IF NOT EXISTS cn_newsletter_signups (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'site',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  unsubscribed_at TEXT
);

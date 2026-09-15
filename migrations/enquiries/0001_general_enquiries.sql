-- Additive general contact records only. Apply explicitly; never during build.
CREATE TABLE IF NOT EXISTS cn_general_enquiries (
  id TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  consent_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_general_enquiries_created ON cn_general_enquiries(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS cn_general_enquiries_status ON cn_general_enquiries(status, created_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS cn_general_enquiry_events (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES cn_general_enquiries(id),
  revision INTEGER NOT NULL,
  status TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(enquiry_id, revision)
);
CREATE TABLE IF NOT EXISTS cn_general_enquiry_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Staff photo uploads for news and other CMS content (11 Oct 2026).
-- Images are stored base64-encoded (resized in the browser to <= 2000px, <= 1.4 MB, stays under the D1 2 MB value limit) and served
-- publicly at /images/uploads/<id>.<ext> by the Worker with long-lived caching.
CREATE TABLE IF NOT EXISTS cn_media (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  data_base64 TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  original_name TEXT,
  uploaded_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_media_created ON cn_media(created_at);

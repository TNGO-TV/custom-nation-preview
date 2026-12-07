-- CMS v2 schema (6 Dec 2026): structured D1 documents, revisions, media usage index, and TNGO shoppable videos.

CREATE TABLE IF NOT EXISTS cms_documents (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('homepage', 'brand', 'go-custom', 'special', 'hotspot-banner', 'news', 'usa', 'page', 'tngo-video')),
  slug TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  draft_json TEXT NOT NULL CHECK (json_valid(draft_json)),
  published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
  scheduled_at TEXT,
  source TEXT NOT NULL DEFAULT 'cms' CHECK (source IN ('cms', 'notion', 'seed')),
  cms_edited INTEGER NOT NULL DEFAULT 0 CHECK (cms_edited IN (0, 1)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  published_revision INTEGER,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  archived_at TEXT,
  UNIQUE(kind, slug)
);
CREATE INDEX IF NOT EXISTS cms_documents_kind_status ON cms_documents(kind, status);
CREATE INDEX IF NOT EXISTS cms_documents_scheduled ON cms_documents(status, scheduled_at);

CREATE TABLE IF NOT EXISTS cms_revisions (
  id TEXT PRIMARY KEY NOT NULL,
  document_id TEXT NOT NULL REFERENCES cms_documents(id),
  revision INTEGER NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('save', 'publish', 'schedule', 'unpublish', 'archive', 'restore', 'rollback', 'import')),
  snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  actor_email TEXT NOT NULL DEFAULT '',
  actor_name TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cms_revisions_doc ON cms_revisions(document_id, revision DESC);

CREATE TABLE IF NOT EXISTS cms_media_usage (
  media_src TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  slot TEXT NOT NULL DEFAULT 'general',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (media_src, entity_type, entity_id, slot)
);
CREATE INDEX IF NOT EXISTS cms_media_usage_src ON cms_media_usage(media_src);

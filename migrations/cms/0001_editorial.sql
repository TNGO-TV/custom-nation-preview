-- Additive schema only. Task 3 applies after backup; no legacy tables are changed.
CREATE TABLE cn_editorial_records (
  kind TEXT NOT NULL CHECK (kind IN ('brand','collection','article','page')),
  slug TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  draft_json TEXT NOT NULL CHECK (json_valid(draft_json)),
  published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  last_action TEXT NOT NULL CHECK (last_action IN ('save','publish','unpublish','import')),
  PRIMARY KEY (kind, slug)
);
CREATE TABLE cn_editorial_events (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  slug TEXT NOT NULL,
  revision INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (kind, slug, revision)
);
CREATE TRIGGER cn_editorial_insert_audit AFTER INSERT ON cn_editorial_records BEGIN
  INSERT INTO cn_editorial_events (kind,slug,revision,action,actor,created_at)
  VALUES (NEW.kind,NEW.slug,NEW.revision,NEW.last_action,NEW.updated_by,NEW.updated_at);
END;
CREATE TRIGGER cn_editorial_update_audit AFTER UPDATE ON cn_editorial_records BEGIN
  INSERT INTO cn_editorial_events (kind,slug,revision,action,actor,created_at)
  VALUES (NEW.kind,NEW.slug,NEW.revision,NEW.last_action,NEW.updated_by,NEW.updated_at);
END;

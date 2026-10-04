-- Allow the hotspot-banner content kind. SQLite cannot alter a CHECK, so the
-- editorial table is rebuilt with the kinds Operations already edits, plus
-- hotspot-banner. Rows are copied. Coming Soon is not touched.
DROP TRIGGER IF EXISTS cn_editorial_insert_audit;
DROP TRIGGER IF EXISTS cn_editorial_update_audit;

CREATE TABLE cn_editorial_records_v2 (
  kind TEXT NOT NULL CHECK (kind IN ('brand','collection','article','page','special','configurator-group','configurator-option','hotspot-banner')),
  slug TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  draft_json TEXT NOT NULL CHECK (json_valid(draft_json)),
  published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  last_action TEXT NOT NULL CHECK (last_action IN ('save','publish','unpublish','import')),
  PRIMARY KEY (kind, slug)
);

INSERT INTO cn_editorial_records_v2 (kind, slug, revision, draft_json, published_json, updated_at, updated_by, last_action)
SELECT kind, slug, revision, draft_json, published_json, updated_at, updated_by, last_action
FROM cn_editorial_records;

DROP TABLE cn_editorial_records;
ALTER TABLE cn_editorial_records_v2 RENAME TO cn_editorial_records;

CREATE TRIGGER cn_editorial_insert_audit AFTER INSERT ON cn_editorial_records BEGIN
  INSERT INTO cn_editorial_events (kind,slug,revision,action,actor,created_at)
  VALUES (NEW.kind,NEW.slug,NEW.revision,NEW.last_action,NEW.updated_by,NEW.updated_at);
END;
CREATE TRIGGER cn_editorial_update_audit AFTER UPDATE ON cn_editorial_records BEGIN
  INSERT INTO cn_editorial_events (kind,slug,revision,action,actor,created_at)
  VALUES (NEW.kind,NEW.slug,NEW.revision,NEW.last_action,NEW.updated_by,NEW.updated_at);
END;

#!/usr/bin/env python3
"""Validate an additive CMS migration against a schema-only production snapshot."""
import hashlib
import json
from pathlib import Path
import sqlite3
import sys

schema_path = Path(sys.argv[1])
migration_paths = list(map(Path, sys.argv[2:-1]))
output_path = Path(sys.argv[-1])
snapshot = json.loads(schema_path.read_text())
schema = [row for result in snapshot for row in result.get('results', [])]
db = sqlite3.connect(':memory:')
for row in schema:
    db.execute(row['sql'])
original = dict(db.execute("SELECT name,sql FROM sqlite_master WHERE type='table'"))
for migration_path in migration_paths:
    db.executescript(migration_path.read_text())
after = dict(db.execute("SELECT name,sql FROM sqlite_master WHERE type='table'"))
assert all(after.get(name) == sql for name, sql in original.items()), 'Legacy table changed'
expected = {'cn_editorial_records', 'cn_editorial_events'}
if len(migration_paths) > 1:
    expected |= {'cn_general_enquiries', 'cn_general_enquiry_events', 'cn_general_enquiry_limits'}
assert set(after) - set(original) == expected, 'Unexpected tables'
# Isolated synthetic row validates database-level revision/audit atomicity.
db.execute("INSERT INTO cn_editorial_records VALUES ('page','release-fixture',1,'{}',NULL,'2026-09-15','fixture@example.invalid','save')")
assert db.execute('SELECT count(*) FROM cn_editorial_events').fetchone()[0] == 1
try:
    # Duplicate audit revision must abort the parent write as well.
    db.execute("UPDATE cn_editorial_records SET draft_json='[1]' WHERE slug='release-fixture'")
except sqlite3.IntegrityError:
    pass
else:
    raise AssertionError('Audit failure did not abort update')
assert db.execute('SELECT draft_json FROM cn_editorial_records').fetchone()[0] == '{}'
db.execute("UPDATE cn_editorial_records SET revision=2,published_json=draft_json,last_action='publish' WHERE slug='release-fixture' AND revision=1")
assert db.execute('SELECT count(*) FROM cn_editorial_events').fetchone()[0] == 2
report = {
    'ok': True,
    'migrations': {str(p): hashlib.sha256(p.read_bytes()).hexdigest() for p in migration_paths},
    'schemaSnapshotSha256': hashlib.sha256(schema_path.read_bytes()).hexdigest(),
    'legacyTablesPreserved': sorted(original),
    'addedTables': sorted(set(after) - set(original)),
    'atomicAuditTrigger': True,
    'database': 'in-memory schema copy and synthetic fixture only',
    'limitation': 'SQLite compatibility check; built D1 runtime and production backup still required',
}
output_path.parent.mkdir(parents=True, exist_ok=True)
output_path.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))

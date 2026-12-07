#!/usr/bin/env node
/**
 * Re-runnable CLI migration script: copies legacy `cn_workspace_state` JSON records into the
 * normalized relational tables and verifies exact before/after count parity.
 *
 * Usage (local SQLite D1 file):
 *   node --experimental-strip-types scripts/migrate-workspace-to-d1.mjs path/to/local.sqlite
 */
import { sqliteD1 } from "./d1-sqlite.mjs";
import { migrateWorkspaceToRelational } from "../server/workspace-migration.ts";

const target = process.argv[2];
if (!target) {
  console.error("Usage: node --experimental-strip-types scripts/migrate-workspace-to-d1.mjs <sqlite-file-path>");
  process.exit(1);
}

const db = sqliteD1(target);
const report = await migrateWorkspaceToRelational(db);
console.log(JSON.stringify(report, null, 2));
if (!report.parityOk) {
  console.error("Migration count parity check failed.");
  process.exit(2);
}

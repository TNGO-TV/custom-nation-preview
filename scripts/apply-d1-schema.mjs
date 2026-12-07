#!/usr/bin/env node
/**
 * Apply the D1 schema once per deploy (called from .github/workflows/deploy-live.yml before `wrangler deploy`).
 *
 * One SELECT when `cn_schema_version` already matches SCHEMA_VERSION; otherwise runs the idempotent
 * CREATE ... IF NOT EXISTS / additive-column bootstrap, records the version and carries legacy editorial
 * records over (INSERT OR IGNORE). Never drops or rewrites existing rows.
 *
 * Usage: CLOUDFLARE_API_TOKEN=... node --experimental-strip-types scripts/apply-d1-schema.mjs [--force]
 */
import { remoteD1 } from "./d1-remote.mjs";
import { ensureRelationalSchema, readSchemaVersion, SCHEMA_VERSION } from "../server/db-bootstrap.ts";
import { carryOverLegacyEditorial } from "../server/cms-v2.ts";

const force = process.argv.includes("--force");
const db = remoteD1();
const before = await readSchemaVersion(db);
if (!force && before >= SCHEMA_VERSION) {
  console.log(`D1 schema already at version ${before}; nothing to do (${db.queryCount} query).`);
  process.exit(0);
}
await ensureRelationalSchema(db);
await carryOverLegacyEditorial(db);
const after = await readSchemaVersion(db);
console.log(`D1 schema applied: version ${before} → ${after} (${db.queryCount} queries).`);
if (after < SCHEMA_VERSION) process.exit(2);

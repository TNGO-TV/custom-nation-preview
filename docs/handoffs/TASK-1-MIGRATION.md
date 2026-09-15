# Task 1 — D1 migration and staff acceptance

## Storage decision and live inspection

Read-only inspection on 15 September 2026 queried `sqlite_schema` on the configured production D1. Receipt: `evidence/TASK-1-D1-SCHEMA.json` (`rows_written: 0`, `changed_db: false`). No customer rows, CMS drafts or secrets were fetched.

The existing `content_entries` uses `id`, `kind`, `slug`, `draft_json`, `published_json` (empty string default), `publication` (`inherit` default), `version`, `updated_at`, `published_at`, `actor`. The recovered editor uses `{kind,slug,draft,published,revision,status,updated_at}`, with different brand/page fields. Reinterpreting legacy JSON as the recovered contract would risk both data loss and incorrect publication.

The additive migration creates two namespaced tables and two audit triggers. It alters no existing table. `cn_editorial_records` stores draft/published snapshots, revision and staff attribution; `cn_editorial_events` records each successful revision. SQL compare-and-set and insert/update triggers make the content change and its audit event atomic. The old application and all old data remain intact for rollback.

## Task 3 production procedure — not executed by Task 1

Run from the integrated release checkout. Use the existing database binding and account. Before proceeding, verify the active Worker version and reserve an access-controlled backup directory outside Git. The backup includes private records: do not upload it to a public artifact or print its contents.

```bash
# Record the currently deployed version and the D1 recovery bookmark.
npx wrangler versions list --config wrangler.jsonc
npx wrangler d1 time-travel info custom-nation-d1 --config wrangler.jsonc
# Replace the example path with the reserved private backup location.
npx wrangler d1 export custom-nation-d1 --remote --config wrangler.jsonc --output /PRIVATE-BACKUP/custom-nation-before-cms.sql
# Verify backup completion and checksum before migration.
sha256sum /PRIVATE-BACKUP/custom-nation-before-cms.sql
# Read-only preflight: this must return no rows before the first application.
npx wrangler d1 execute custom-nation-d1 --remote --config wrangler.jsonc --command "SELECT name FROM sqlite_schema WHERE name IN ('cn_editorial_records','cn_editorial_events','cn_editorial_insert_audit','cn_editorial_update_audit')"
# Schema-only, explicitly additive; review the SQL first.
npx wrangler d1 execute custom-nation-d1 --remote --config wrangler.jsonc --file migrations/cms/0001_editorial.sql
# Verify the four objects exist.
npx wrangler d1 execute custom-nation-d1 --remote --config wrangler.jsonc --command "SELECT type,name FROM sqlite_schema WHERE name LIKE 'cn_editorial_%' ORDER BY type,name"
```

The migration intentionally omits `IF NOT EXISTS`: an unexpected existing schema must be reviewed, not silently accepted. If interrupted, inspect the four objects and definitions before retrying. Do not run the old application's migration runner: this SQL is separate from the imported PostgreSQL/PGLite migration directory. No application request creates tables automatically.

Build and deploy only through Task 3's existing release workflow after integration checks. Preserve runtime secrets, the registered `/auth/callback`, the allowlist and the Coming Soon decision.

## Fallback and optional editorial import

**Recommended launch path: schema only, no bulk import.** Absent keys deliberately use the *integrated source* `catalogue-data.json`, `homepage-data.json`, `usa-data.json`, `news-data.json`, so Task 2's current approved copy is retained. Staff see these entries as revision 0. First save creates a durable draft and preserves the current published fallback. Publish exposes the saved snapshot. Unpublish stores a null publication and suppresses fallback, including after restart/redeployment. Hiding a brand also removes its collection entries from the public projection. Source files are never rewritten by the production editor.

`data/cms-seed.json` contains 63 informational editorial entries and 12 unsupported configurator entries. The seed may contain copy superseded by Task 2. It is **not** automatically bundled into the server or imported. If reviewed historical drafts are needed, prepare a reviewed editorial-only JSON file and generate SQL:

```bash
node scripts/cms-import.mjs /PRIVATE-BACKUP/reviewed-editorial.json /PRIVATE-BACKUP/reviewed-editorial.sql
# Review every publication state and compare with the integrated source before applying.
npx wrangler d1 execute custom-nation-d1 --remote --config wrangler.jsonc --file /PRIVATE-BACKUP/reviewed-editorial.sql
```

The generator validates fields, URLs, dates and slugs; excludes unsupported kinds; rejects duplicate keys; and uses `ON CONFLICT DO NOTHING` so existing CMS edits survive. This is not a legacy `content_entries` conversion. Do not pass a customer ledger. A null imported publication hides that key immediately, and a published imported snapshot overrides current source copy. The import actor is `reviewed-editorial-import`; later edits use the signed-in staff email. Preview generation from the checked-in seed passed locally; no production import was run.

## Rollback and data risks

Prefer Worker rollback to the exact version recorded immediately before integration. Leave additive CMS tables in place: they do not affect the old Worker, and retaining them preserves staff edits for recovery. The older Worker will not display newer CMS edits. Record that visibility change before rollback.

Never restore the entire D1 backup merely to undo CMS code: it can erase unrelated customer changes made since the backup. Whole-database Time Travel/restore requires Task 3's explicit incident decision. If removal of the new schema is necessary, first export its current content/events, stop CMS writes by rolling back the Worker, then separately review removal of these four namespaced objects. Dropping the tables deletes new drafts, publication states and audit history; it is not a routine rollback step. Re-importing source later will not recover those edits.

D1 errors fail closed with 503. They never fall back to potentially unpublished seed copy. Production must have the migration before CMS activation. Legacy hosted CMS overrides are preserved in their existing table but are not silently applied to the new field contract; review/mapping is a separate content decision before public launch.

## Safe real staff acceptance — Task 3 coordinates account interaction

1. Open `https://custom-nation.zenas-capetown.workers.dev/auth/staff` in a normal browser and choose an allowlisted Google account. The account owner completes Google/2FA directly; never share passwords, cookies, tokens or codes in chat.
2. Confirm Operations shows the actual staff name/email and opens Website content. Verify unconnected sections explain their unavailable state and offer no financial/account mutations.
3. Use a clearly named synthetic **news article** containing no customer or product transaction data. Save a draft, reload and reopen it. Verify its revision and staff attribution. Read `/api/public/content` anonymously: the draft must be absent.
4. Publish the article. Read the anonymous projection in a private window: the saved article should now appear without a build. While Coming Soon remains enabled, brand/news page navigation is intentionally gated. After Task 3's approved full-site activation, verify `/news` and its detail route, brand pages, home, USA copy, sidebar/navigation, and fresh browser navigation show the same publication state.
5. Open the same entry in two tabs. Save one, then save the older tab: it must report a newer-version conflict, preserving the first save. Reopen the stale tab.
6. Unpublish the test article and verify it disappears anonymously while its draft remains in Operations. Retain it as an unpublished acceptance record, or arrange separate cleanup; no delete API exists.
7. Sign out. Verify Operations redirects, `/api/content` returns 401, and a non-allowlisted Google account is denied. The account owner performs this check directly.

Local automated tests use an HMAC-signed synthetic session with a local-only test secret. No production bypass or test-login route is introduced. Real Google account acceptance is outstanding until the owner performs these steps after Task 3 integration.

## Reproduce validation

```bash
npm ci --ignore-scripts
npm run typecheck
npm run lint
npm test
npm run build
node scripts/cms-worker-acceptance.mjs
npm run deploy:check
```

The built-Worker acceptance creates an isolated local D1, applies the schema locally, starts the actual generated Worker, exercises HTTP and the compiled public loader, verifies the editor in Chromium, restarts it twice, checks publication and audit consistency, then deletes only the isolated test storage. It preserves Coming Soon and hashes the built modules to prove no rebuild occurred during save/restart/publish/read. Optional `CMS_ACCEPTANCE_RECEIPT=/path/result.json` saves a compact receipt. Workerd requires local sockets; use the runtime-capable environment. Tests do not depend on a logged-in Cloudflare account or production secrets.

Generated binding types are checked in as a focused excerpt to avoid replacing browser DOM declarations. Regenerate after binding changes with `npx wrangler types` then `node scripts/cms-binding-types.mjs`.

References: [D1 batch/transaction semantics](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Workers practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/). A rejected-body local-proxy failure matched [workers-sdk #15203](https://github.com/cloudflare/workers-sdk/issues/15203); the server now drains rejected streams within a fixed bound without parsing unauthorised payloads.

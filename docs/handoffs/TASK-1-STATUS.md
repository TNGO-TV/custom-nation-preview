# Task 1 — complete for Task 3 integration

**Implementation commit:** `8442c87a8d51b43e7570a486e11766bd88ff92ec`

**Branch:** `codex/launch-cms` in `custom-nation-preview`

**Worktree:** `/srv/ammosync/workspaces/custom-nation/work/launch-cms`

**Status:** Local built-Worker acceptance passed. Production migrations, deployment and real Google account acceptance are reserved for Task 3. Integrate the branch tip, including the documentation commit containing this status.

## Completed behavior

- D1-backed informational brand, collection, article and home/USA page editing. Existing field names and record/response shapes are preserved; `updatedBy` adds signed-in staff attribution.
- Staff can save a draft, reopen after Worker restart, publish without rebuilding, and unpublish while retaining the draft. Public reads omit drafts, staff attribution, customers and secrets. Source-backed unpublish remains hidden; a hidden brand also suppresses its collection entries. D1 errors return 503 rather than restoring source fallback.
- Parameterised SQL, bounded JSON (128 KiB), schema validation, safe local/HTTPS media addresses, signed staff sessions, current allowlist checks and same-origin writes. Atomic revision checks reject concurrent edits with 409. Audit triggers commit with the content mutation; a failed audit rolls back the write.
- Operations opens the real staff identity and editor, with media previews/load errors. Unconnected client/quote/delivery/accounting/email sections explain their unavailable status and expose no working-looking transaction actions. Coming Soon remains enabled and is explained in the editor.
- Request-scoped public projection connected to brand/directory/collection/news loaders, home/USA content, sidebar and brand navigation. The framework's compiled public loader was exercised over its real HTTP transport. No per-request mutation of module-level arrays.

## Validation

| Check | Result |
| --- | --- |
| Existing lockfile install | Passed; no dependency/lockfile change |
| TypeScript | Passed |
| ESLint | 0 errors; 15 inherited warnings |
| Full test suite | **269 passed, 4 skipped, 0 failed**; includes 12 new D1/validation/import tests |
| Built Cloudflare Worker acceptance | **15 checks passed** against isolated local D1 |
| Chromium staff editor | Actual signed-in identity; save → reload/reopen → publish → anonymous read → unpublish; no page JavaScript errors |
| Cloudflare production build | Passed |
| Deployment dry run | Passed; no deployment performed |
| Full implementation diff check | Passed |
| Production D1 inspection | Read-only schema query; 0 rows written; database unchanged |

The built Worker was restarted twice with persistent local storage. The executable module hash remained unchanged during save/restart/publish/read. HTTP coverage includes anonymous/expired/non-allowlisted access, missing/cross-origin writes, malformed/oversized payloads, stale/concurrent writes, source-backed unpublish, publication privacy, D1 failure and audit consistency. Synthetic records/sessions only; no production credentials were copied into the test environment.

Receipts: [validation](evidence/TASK-1-VALIDATION.json), [built Worker/browser checks](evidence/TASK-1-WORKER-ACCEPTANCE.json), [actual production schema](evidence/TASK-1-D1-SCHEMA.json).

## Migration, integration and acceptance handoff

**Exact migration/backup/import commands, rollback risks and real staff sign-in procedure:** [TASK-1-MIGRATION.md](TASK-1-MIGRATION.md).

Schema-only migration: `migrations/cms/0001_editorial.sql`. Creates only `cn_editorial_records`, `cn_editorial_events` and their two audit triggers. Does not repurpose the incompatible legacy `content_entries` table or alter customer data. Recommended launch path is schema only, letting the integrated Task 2 source provide fallback until staff edit a record. Optional reviewed editorial import is prepared and tested for non-overwrite behavior; 12 configurator entries are excluded. Do not blindly import superseded seed copy.

**Shared-file notice:** [TASK-1-INTERFACE.md](TASK-1-INTERFACE.md). Task 3 must combine the small data hooks/imports in public components and route-loader changes with Task 2's copy/media changes. Preserve the single `vite.config.ts` addition externalizing `cloudflare:workers` for the server loader. No Worker target, runtime secrets, Google callback, DNS or Coming Soon flag changes were made.

## Remaining release work

1. Task 3 backs up D1, reviews/applies the additive schema, integrates both branches, and deploys through the existing Worker release workflow.
2. Existing legacy content overrides remain preserved in their original table but are not automatically interpreted as the recovered field contract. Task 3 reviews any desired legacy content mapping before public launch.
3. The owner completes the allowed/denied real Google account checks after integration; no secrets or login codes are requested in chat.
4. Task 3 verifies the full informational site after its approved Coming Soon decision. This task verified the built editor, APIs and compiled public loader while preserving the gate; it does not claim ungated production-page acceptance.
5. File upload, quote/configurator/accounting/email integrations remain unavailable and with their separate owners.

No production migration, publication, notification, customer-ledger import or unrelated project change was performed.

## Changed files in the implementation commit

```text
docs/handoffs/TASK-1-INTERFACE.md
docs/handoffs/TASK-1-MIGRATION.md
docs/handoffs/evidence/TASK-1-D1-SCHEMA.json
docs/handoffs/evidence/TASK-1-VALIDATION.json
docs/handoffs/evidence/TASK-1-WORKER-ACCEPTANCE.json
migrations/cms/0001_editorial.sql
scripts/cms-binding-types.mjs
scripts/cms-import.mjs
scripts/cms-schema.ts
scripts/cms-store.test.mjs
scripts/cms-store.ts
scripts/cms-worker-acceptance.mjs
scripts/staff-access.mjs
server/cloudflare-bindings.d.ts
server/editorial.ts
server/env.d.ts
server/middleware/custom-nation-access.ts
server/staff-env.ts
src/components/brand-directory.tsx
src/components/content-manager.tsx
src/components/full-home.tsx
src/components/news-sidebar.tsx
src/components/portal-shell.tsx
src/components/site-chrome.tsx
src/components/usa-page.tsx
src/lib/catalogue.ts
src/lib/cms-media.ts
src/lib/content-types.ts
src/lib/published-content-loader.ts
src/lib/published-content.ts
src/lib/use-published-content.ts
src/routes/__root.tsx
src/routes/brands.tsx
src/routes/brands_.$slug.tsx
src/routes/brands_.associated.tsx
src/routes/collection.$slug.tsx
src/routes/news.tsx
src/routes/news_.$slug.tsx
src/routes/operations.tsx
vite.config.ts
```

This status file is added in the following documentation commit. Workflow receipt: one locked install, zero helpers, focused local D1 and Worker/browser acceptance, no repeated source recovery. Build/runtime-test retries resolved import integration and rejected-stream cleanup; the transport harness was corrected to send framework RPC headers. Exact model token/cache totals are not exposed and were not estimated.

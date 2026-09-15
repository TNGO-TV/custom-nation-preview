# Custom Nation — gated production release

Released 15 September 2026 at 00:53:43 UTC, following the owner’s instruction: **“Publish but keep everything behind the coming soon”.**

## Live result

- [Website](https://custom-nation.zenas-capetown.workers.dev): Coming Soon remains enabled. Full public pages, anonymous content API/RPC and public enquiry form/submission remain closed.
- [Staff sign-in](https://custom-nation.zenas-capetown.workers.dev/auth/staff): protected CMS and general enquiry inbox deployed, including staff navigation.
- Worker `custom-nation`, version `4cb79994-1c7e-475c-a028-2f9fd45de24e`, confirmed at 100% traffic.
- Exact deployed application source: `1aee238875aa42b94dcd2285e9e4b8b7d6408c82`, pushed to `codex/launch-release`. Later documentation-only commits do not change this source identity.
- Integrated CMS tip `c11c7d7`, content tip `16e511f`, enquiry tip `49650b2`; full identities in [Task 3 status](handoffs/TASK-3-STATUS.md).

## Data and recovery

Applied `migrations/cms/0001_editorial.sql` and `migrations/enquiries/0001_general_enquiries.sql` to existing D1 `custom-nation-d1` (`479d4c1b-432b-4491-ac74-c78428e83401`). Added five tables, two audit triggers and two enquiry indexes. All 14 pre-existing table definitions remain unchanged. No production customer imports, seeds or synthetic enquiry submissions ran.

Cloudflare-hosted Time Travel recovery was verified and a final pre-migration bookmark captured. No private SQL export or restore ran. See [recovery plan](handoffs/TASK-3-RECOVERY.md) for the bookmark and retention limits. Application rollback version: `6299d2d8-27c1-451a-a9bb-8a55cac5f336`; preserve all additive tables and later staff data when rolling back code.

## Verification

- Typecheck, lint (0 errors, 15 inherited warnings), Cloudflare build and dry run passed; **278 tests passed, four platform-document tests skipped**.
- Local full-site validation: 149 browser checks and 15 built CMS acceptance checks, plus enquiry submission/inbox, navigation, concurrency and privacy checks using synthetic local fixtures.
- Final gated local validation: 42 HTTP, 11 session/origin, six gated CMS and 24 browser checks passed.
- Live after deployment: **42 read-only HTTP and 24 browser checks passed**, including desktop/mobile Coming Soon and protected route boundaries.
- **Real allowed/denied Google login and production editor save/publish/unpublish acceptance remain outstanding.** Follow [staff acceptance steps](handoffs/STAFF-ACCEPTANCE-GATED.md). Automated synthetic sessions do not establish real-account acceptance.

Evidence is ignored under `.local-data/release-evidence/`: `deployment.log`, `postdeploy-versions.json`, `live-final-http.json`, `live-final-browser/`, production migration/schema receipts and `premigration-bookmark-final.json`. Companion JSON records machine-readable release identity.

The existing Worker, D1, Google callback and dashboard variables were preserved. No main merge, DNS cutover or external integration activation occurred. Full public launch requires a new owner instruction.

# Task 3 acceptance — gated release

Executed 15 September 2026. The owner directed publication with Coming Soon retained. Full-site checks below ran locally; the live result is deliberately gated. See [release receipt](../CLOUDFLARE-GATED-RELEASE-20260915.md).

| Area | Result |
| --- | --- |
| Source/runtime | Exact three owner tips integrated; deployed source `1aee238`; live version `4cb79994-1c7e-475c-a028-2f9fd45de24e` at 100% |
| Public routing/media/layout | 149 local full-site browser checks passed; seven exclusive brands in order, nine associated brands, four viewport sizes, internal links/assets |
| CMS durability/privacy | 15 built Worker checks passed locally, including browser editing, restart/reopen/publish, unpublish, draft privacy, concurrency and audit atomicity |
| Enquiries | Synthetic local submission, duplicate/rate limits, protected status update/reload and text escaping passed |
| Final Coming Soon boundary | Local 42 HTTP, 11 session/origin, six gated CMS and 24 browser checks passed; public form/submission and anonymous content API/RPC closed |
| Live routes/browser | 42 read-only HTTP and 24 desktop/mobile browser checks passed after deployment |
| Build/tests | Typecheck, build/dry run, lint 0 errors/15 inherited warnings; 278 tests passed, four platform-document skips |
| Optional flows | Unconnected forms do not mount; unavailable messaging and navigation checks passed locally; full public site remains gated |
| Data safety | Both additive migrations applied; five new tables; all 14 existing table definitions unchanged; no production import/seed/test enquiry |
| Recovery | Pre-migration Cloudflare Time Travel bookmark captured; previous Worker version retained; source pushed; see recovery plan |
| Real staff/auth/editor | Outstanding: real allowed/denied Google accounts, production editor save/publish/unpublish and logout; follow STAFF-ACCEPTANCE-GATED.md |
| Full public launch | Withheld by owner instruction; no gate removal authorized |

## Rollback contract

Use the previous Worker version in `TASK-3-RECOVERY.md`. Code rollback preserves all additive tables and staff data. Whole-database restore is an incident action that discards intervening writes; it was not executed or represented as tested. Private records were not exported locally. Do not remove Coming Soon without a new owner instruction.

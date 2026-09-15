# Task 3 — release status

Updated 2026-09-15. **In progress; no new deployment or production migration.**

## Verified baseline

- Release worktree: `/srv/ammosync/workspaces/custom-nation/work/launch-release`, branch `codex/launch-release`.
- Remote main checked with `git ls-remote`: `d51669335d5b669ea34d08d1d9143744734ac805`.
- Both remote implementation branches currently at `3abfe846059044837fadda84ef6b5fe1e1994e36`; Tasks 1 and 2 are actively implementing. Integrate only their completed exact SHAs.
- Current checkout starts at `3abfe846059044837fadda84ef6b5fe1e1994e36` (handoff documentation on top of main).
- Locked clean installation passed. Current production dependency audit: zero vulnerabilities. Baseline typecheck and lint pass (15 inherited warnings); 257 tests pass, 4 skip; Cloudflare build and generated-config dry run pass. Tests required process access outside the sandbox. Live HTTP: 33 checks pass. Live browser: 12 route/viewport cases plus 12 links pass at 320/390/768/1440; these are Coming Soon checks only.
- Read-only Cloudflare audit confirms active version `6299d2d8-27c1-451a-a9bb-8a55cac5f336` at 100%. Existing D1 has 14 tables including legacy `content_entries`; schema-only evidence saved. No rows read or written.
- Evidence directory (ignored): `.local-data/release-evidence/`.

## Coordination / launch blockers

**Task 1 runtime finding:** `node scripts/release-session-check.mjs` on the baseline built Worker (loopback 18973, synthetic staff) passes 10/11 cases, but cross-origin POST `/api/content` with JSON body returns Wrangler ProxyWorker 500 `Network connection lost` instead of 403, repeated twice. Missing-origin POST and cross-origin bodyless logout return 403. Recheck on integrated middleware; investigate unread request-body rejection if still present. Evidence `.local-data/release-evidence/local-session.json` and `local-worker.log`. Follow-up isolates this to reused Node sockets through Wrangler after early body rejection: each request with `Connection: close` returns the correct 403/503. The local harness now uses independent connections and all 11 cases pass; original failure evidence retained as `local-session-proxy-failure.json`. Production/live browser origin acceptance remains required. No application auth policy was loosened.

Task 1 owns durable editing, public loaders and Operations; Task 2 owns public presentation. Neither implementation is taken over here.

**Public UI contract needed:** `/customise` currently advertises a rifle configuration/quote flow and `/account` presents an unconnected client login. Full informational launch must clearly render unavailable states and prevent fake submissions. Task 2 should own the public unavailable presentation; Task 1 should keep unsupported APIs closed. This request is limited to launch availability messaging, not implementing these integrations. Review `/experience` and customer document routes too.

Coming Soon stays enabled until content decisions, durable editing acceptance and real staff login acceptance pass. No default-branch merge is authorized for this release; push exact deployed source on the release branch. DNS cutover is outside this deployment authority.

## Backup method — safer recovery path verified

Automatic approval review rejected the full remote D1 export because it may copy private customer/session/accounting data and requires explicit authorization for that sensitive copy. Requested owner approval for a restricted Git-ignored SQL backup at `.local-data/release-backups/d1-before-launch-20260915.sql`. No export or production mutation ran. A safer alternative subsequently passed: read-only D1 Time Travel returned a valid recovery bookmark and matching database metadata. Use Cloudflare-hosted recovery history and refresh the bookmark immediately before migration; no private payload is copied. See TASK-3-RECOVERY.md. The pending local-export approval is no longer required for this path; do not run the rejected export without an explicit answer.

## Next

Complete independent runtime/security audit and acceptance harness, then integrate completed owners' commits; compare migrations with live schema; back up before any production changes. Record actual local/live results separately. Real Google allowed/denied account and live editor acceptance requires owner interaction, never passwords or secrets in chat.

## Shared integration details

Task 1 interface read: `migrations/cms/0001_editorial.sql` adds `cn_editorial_records` and `cn_editorial_events`; old `content_entries` remains. Published endpoint `/api/public/content` intentionally permits anonymous safe reads; the release security harness must treat it separately from private APIs. Keep Task 1 hooks/imports when integrating Task 2 markup. Local release test ports: 18973/18974.

Task 2 flags the inherited ordering UI for release handling. Proposed Task 3 integration change: render a static, clearly unavailable page for `/customise`, `/account`, `/account/documents/*` and `/experience` before those components mount; disable customer calls without changing quote/configurator logic. Apply only after owners finish overlapping route/root work, preserving their loaders and markup.

Migration compatibility: proposed CMS schema SHA-256 `fbd20efaa81ca8f326ae3da95128f43602f116d6dba8b5a742be3342304b35a7` passes schema-only in-memory SQLite validation against all 14 existing table definitions. Only two CMS tables added; audit trigger failure rolls back parent mutation. This is not a real D1 persistence check. Evidence: `.local-data/release-evidence/migration-compatibility.json`.

Task 2 provenance explicitly assigns unfinished newsletter/builder availability to Task 3. Release branch now prepares `LaunchUnavailable` and `isUnavailableLaunchPath` (root wiring awaits Task 1 commit), and gates the newsletter signup component with an unavailable notice while retaining its disconnected implementation. Coming Soon remains true.

Integration review note (Task 1 work in progress): `__root` currently returns null published context for every Coming Soon request and for `/account*`, while shared `SiteHeader` now calls the strict `usePublishedContent`. Verify `/privacy` with the gate on and the new unavailable account page; load public context wherever shared chrome is mounted. Task 3 will check/fix this after the exact owner commit.

Task 2 integrated: implementation `2a202bbc66a775824f6680e2b9ab851376c745dc`, status/ownership tip `16e511f617e50f186e2075f2a15b0b3b4be7c32d`. Following its explicit handoff, release presentation removes the live-ordering explainer and replaces it with an unavailable service notice, labels client portal availability and keeps underlying configurator/account implementations untouched.

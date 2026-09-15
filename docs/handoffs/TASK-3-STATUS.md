# Task 3 — release status

Updated 2026-09-15. **In progress; no new deployment or production migration.**

## Verified baseline

- Release worktree: `/srv/ammosync/workspaces/custom-nation/work/launch-release`, branch `codex/launch-release`.
- Remote main checked with `git ls-remote`: `d51669335d5b669ea34d08d1d9143744734ac805`.
- Both remote implementation branches currently at `3abfe846059044837fadda84ef6b5fe1e1994e36`; Tasks 1 and 2 are actively implementing. Integrate only their completed exact SHAs.
- Current checkout starts at `3abfe846059044837fadda84ef6b5fe1e1994e36` (handoff documentation on top of main).
- Locked clean installation passed. Current production dependency audit: zero vulnerabilities. Baseline typecheck and lint pass (15 inherited warnings); 257 tests pass, 4 skip; Cloudflare build and generated-config dry run pass. Tests required process access outside the sandbox. Live HTTP: 33 checks pass. Live browser: 12 route/viewport cases plus 12 links pass at 320/390/768/1440; these are Coming Soon checks only.
- Read-only Cloudflare audit confirms active version `6299d2d8-27c1-451a-a9bb-8a55cac5f336` at 100%. Existing D1 has 15 tables including legacy `content_entries`; schema-only evidence saved. No rows read or written.
- Evidence directory (ignored): `.local-data/release-evidence/`.

## Coordination / launch blockers

Task 1 owns durable editing, public loaders and Operations; Task 2 owns public presentation. Neither implementation is taken over here.

**Public UI contract needed:** `/customise` currently advertises a rifle configuration/quote flow and `/account` presents an unconnected client login. Full informational launch must clearly render unavailable states and prevent fake submissions. Task 2 should own the public unavailable presentation; Task 1 should keep unsupported APIs closed. This request is limited to launch availability messaging, not implementing these integrations. Review `/experience` and customer document routes too.

Coming Soon stays enabled until content decisions, durable editing acceptance and real staff login acceptance pass. No default-branch merge is authorized for this release; push exact deployed source on the release branch. DNS cutover is outside this deployment authority.

## Next

Complete independent runtime/security audit and acceptance harness, then integrate completed owners' commits; compare migrations with live schema; back up before any production changes. Record actual local/live results separately. Real Google allowed/denied account and live editor acceptance requires owner interaction, never passwords or secrets in chat.

## Shared integration details

Task 1 interface read: `migrations/cms/0001_editorial.sql` adds `cn_editorial_records` and `cn_editorial_events`; old `content_entries` remains. Published endpoint `/api/public/content` intentionally permits anonymous safe reads; the release security harness must treat it separately from private APIs. Keep Task 1 hooks/imports when integrating Task 2 markup. Local release test ports: 18973/18974.

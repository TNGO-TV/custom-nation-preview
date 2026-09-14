# Task 1 — production editing and staff access

Work in `/srv/ammosync/workspaces/custom-nation/work/launch-cms`, branch `codex/launch-cms`. Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/CLOUDFLARE-RELEASE-20260915.md` first. Execute this implementation; do not stop at another plan.

## Outcome

Authorised staff can edit brand/page content, save drafts, publish and unpublish on the actual Cloudflare application. Records survive restart and redeployment. Public pages show published edits without a build, and never receive drafts, customer records or secrets.

## Starting points

- `scripts/cms-api-plugin.mjs`: recovered editor behavior and response shapes; do not port its unrelated quote, financial, fulfilment or OTP handlers.
- `server/middleware/custom-nation-access.ts`: currently blocks unsupported production data APIs with 503 after staff authentication.
- `scripts/staff-access.mjs`: shared Google, session, allowlist and origin checks; preserve its secure defaults and registered callback.
- `src/components/content-manager.tsx`, `src/routes/operations.tsx`, `src/lib/content-types.ts`: existing staff interface and contracts.
- `src/lib/catalogue.ts`, `homepage.ts`, `usa.ts`, `news.ts`: source-JSON publication consumers that need a durable published-content path.
- `data/cms-seed.json`: existing editorial records. Avoid importing ignored customer ledgers.

## Do

1. Inspect the actual existing D1 schema read-only and compare the old content schema with the recovered shapes. Propose the smallest compatible/additive storage change; never assume the two applications use the same schema. Prepare schema-only migrations and a reversible migration/import plan. Task 3 owns production application of migrations after backup.
2. Implement server-side content reads and draft/publish/unpublish mutations on D1, using parameterised SQL, bounded/validated payloads, current staff identity and same-origin mutation checks. Preserve optimistic revisions, atomic writes and staff attribution. Concurrent writes must conflict rather than overwrite.
3. Preserve current editor field names and record-response shapes. Support existing image/logo paths and HTTPS media URLs with clear previews/errors. A file-upload library is not an assumed launch prerequisite; coordinate if that additional capability is required.
4. Serve public published content through a distinct safe projection and connect existing public loaders/consumers. Do not mutate module-level content arrays per request. Preserve fallback content deliberately, and ensure unpublishing does not accidentally reveal seed content again.
5. Make Operations load the real staff identity and working content editor. Clearly identify unavailable client/account/quote functions; do not show invented zero counts as real data or enable unconnected actions.
6. Add focused local D1/HTTP tests for draft privacy, publish visibility, unpublish semantics, persistence, stale writes, malformed input, anonymous access and cross-origin rejection. Use isolated synthetic records. Provide a safe real staff sign-in acceptance procedure; request account interaction only when needed, never secrets in chat.

## Boundaries

Own APIs, auth, staff/editor UI, migrations and data-loading modules. Preserve Task 2's copy/media and presentational components. Shared route loader edits are yours; notify Task 3 if they overlap a Task 2 change. Do not change the Coming Soon flag, deploy, run unreviewed production migrations, alter public DNS, rotate existing secrets or implement quote/accounting/email/weapon configuration logic.

## Done when

A built local Cloudflare Worker proves authorised save → restart → reopen → publish → public read without rebuild; drafts stay private; unpublish works; concurrent and unauthorised writes are rejected. Task 3 receives exact migration commands, rollback/data risks, acceptance evidence and commit SHA. Real production acceptance can be coordinated by Task 3 after integration.

Commit and push your branch. Write `docs/handoffs/TASK-1-STATUS.md` with completed behavior, changed files, tests, exact SHA, migration details and remaining blockers. Do not claim production success from a Vite-only test.

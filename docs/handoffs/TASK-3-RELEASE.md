# Task 3 — integration, independent QA and launch

Work in `/srv/ammosync/workspaces/custom-nation/work/launch-release`, branch `codex/launch-release`. Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/CLOUDFLARE-RELEASE-20260915.md` first. You are the only release owner for these three tasks. Start useful independent work immediately; do not merely wait for Tasks 1 and 2.

## Outcome

Integrate the content and CMS changes, verify the full application on the actual Cloudflare runtime, and release the approved informational website to the existing Worker. Publish a precise completion report and leave no ambiguity about what is live or still unavailable.

## Start now

1. Verify the current remote main and Worker version. Inspect routing, deployment configuration, security boundaries, build outputs and known incomplete customer flows. Record the exact release baseline; do not assume the September 15 receipt remains current forever.
2. Build an acceptance matrix covering public routes, seven exclusive/nine associated brands, content publish semantics, anonymous/staff behavior, session/logout/origin checks, phone/tablet/desktop layouts, media/link failures, cache behavior and rollback.
3. Coordinate branches `codex/launch-cms` and `codex/launch-content` through their status files and exact SHAs. If thread tools become available, use compact status snapshots; never take over their files while they are editing.
4. Record the separate quote owner's integration contract/status from existing notes. No selected live quote provider is verified; QuickBooks Online was requested, catalogue loading was outstanding, and Typeform was discussed rather than confirmed. Verify actual evidence before describing any integration as working. Do not implement or duplicate quote/configurator/accounting/email logic.

## Integrate and release

1. Integrate completed task commits into your release branch, preserving both owners' changes. Resolve conflicts using their stated contracts. Do not overwrite the older root checkout.
2. Check the proposed D1 migrations against the real existing schema, back up before production changes and use additive migrations with an explicit rollback/data-preservation plan. Do not seed production with private archive or synthetic customer records.
3. Run a clean install, typecheck, lint, meaningful tests, Cloudflare build, dry run and built-Worker browser/API checks. Require draft/public separation, durable save/publish without rebuild, stale-write protection and real staff login acceptance. Existing 257 passing tests are a baseline, not evidence that the new backend works.
4. Verify owner content decisions. Enable the full site only when the core informational website and editing acceptance criteria pass. Unfinished quote/account integrations should be clearly unavailable and must not fake submission or confirmation; they need not block an otherwise approved informational release. Coordinate any launch-specific UI change with the relevant owner.
5. Reuse Worker `custom-nation`, its existing D1 and registered Google `/auth/callback`; preserve runtime secrets and dashboard variables. Commit the exact application source, deploy using the generated Cloudflare configuration, and save the version/commit receipt. The owner has authorised deployment to this Worker. A move of `customnation.co.za` DNS is a separate action requiring verified access and cutover scope.
6. Check the deployed full website, mobile views, real staff content editing and public publication after deployment. Retain the previous version and rollback procedure. No external emails or live quote transactions as tests without explicit authorization.

## Ownership and reporting

Own release scripts/config, acceptance tests, release integration and `src/lib/coming-soon-gate.ts`. Tasks 1 and 2 own their implementation areas. Default-branch merge authority must be explicit for the proposed merge; the earlier owner approval applied to repair PR #1. A deployment does not need to wait for an optional main-branch merge, but keep the exact deployed source safely pushed.

Write `docs/handoffs/TASK-3-STATUS.md` as work progresses and a final release receipt with URL, exact source/version, tests and live acceptance, rollback, private-data handling, source/backup locations and remaining external dependencies. Update the current handoff references so the next task cannot mistake an old Coming Soon release for the full launch.

Do not declare completion while the full site is still gated or the production editor still returns 503. If an external decision blocks launch, finish the independent work and state the exact missing input and affected action.

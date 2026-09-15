# Custom Nation — three-task launch handoff

Prepared 15 September 2026. These are three independent work assignments, not a claim that three new Codex tasks have been launched. This session has no task-creation tool. Open one task per worktree and give it the matching instruction below.

## Start the three tasks

| Task | Working directory | Branch | Instruction |
| --- | --- | --- | --- |
| 1 — Production editing and staff access | `/srv/ammosync/workspaces/custom-nation/work/launch-cms` | `codex/launch-cms` | Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/handoffs/TASK-1-CMS.md`. Execute Task 1 through its acceptance checks. |
| 2 — Brand content and mobile | `/srv/ammosync/workspaces/custom-nation/work/launch-content` | `codex/launch-content` | Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/handoffs/TASK-2-CONTENT.md`. Execute Task 2 through its acceptance checks. |
| 3 — Integration, QA and launch | `/srv/ammosync/workspaces/custom-nation/work/launch-release` | `codex/launch-release` | Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/handoffs/TASK-3-RELEASE.md`. Begin independent release checks now; integrate Tasks 1 and 2 when ready. |

Tasks 1 and 2 work in parallel. Task 3 starts its audit immediately and is the only deployment owner. No source recovery, new site registration or redesign restart is needed.

## Current release work

Task 3 progress, acceptance and blockers: `TASK-3-STATUS.md`, `TASK-3-ACCEPTANCE.md` and `QUOTE-INTEGRATION-STATUS.md` on `codex/launch-release`. The integrated CMS/content/enquiry build is deployed with Coming Soon retained by owner instruction. Current receipt: `../CLOUDFLARE-GATED-RELEASE-20260915.md`. Real staff acceptance remains outstanding; use `STAFF-ACCEPTANCE-GATED.md`.

## Authoritative source and live state

- Canonical private repository: https://github.com/zenascapetown-code/custom-nation-preview
- Merged application baseline: `d51669335d5b669ea34d08d1d9143744734ac805`.
- Repair PR, merged with explicit owner approval: https://github.com/zenascapetown-code/custom-nation-preview/pull/1
- Live website: https://custom-nation.zenas-capetown.workers.dev
- Live staff entry: https://custom-nation.zenas-capetown.workers.dev/auth/staff
- Worker `custom-nation`, account `d7000a5708fdeb67be6e21ee40e9105e`.
- Live version `4cb79994-1c7e-475c-a028-2f9fd45de24e`, deployed application commit `1aee238875aa42b94dcd2285e9e4b8b7d6408c82`.
- Existing D1: binding `DB`, name `custom-nation-d1`, ID `479d4c1b-432b-4491-ac74-c78428e83401`.
- Immediate rollback version `6299d2d8-27c1-451a-a9bb-8a55cac5f336`. Recheck the current active version before each subsequent deployment.
- The current page is **Coming Soon**, not the completed public brand site. The production CMS and general enquiry inbox are deployed with their D1 tables and protected staff navigation. Public pages, anonymous publication transports and public enquiry submission remain closed. Client/accounting integrations remain unavailable; real staff account acceptance is pending.

The owner selected the latest preview design and then explicitly selected the existing Cloudflare website as its destination. Older App Builder/Sites publishing instructions are superseded. The older repository at `/srv/ammosync/workspaces/custom-nation` is a read-only source reference for these tasks; never switch its branch or overwrite its application.

## Preserve

- Cream/ink/red design, no public prices, seven exclusive partner logos/links on the homepage.
- Exclusive order: American Rifle Company, Hardy Rifle, Grayboe, IBI Precision Systems, VOERE, HST Mechanik, Falcon Optical Systems.
- Nine associated brands on one shared page: Borden Accuracy; CRB — Custom Rifle Barrels; Faxon Firearms; Lone Peak Arms; Lothar Walther; PROOF Research; Terminus Actions; TriggerTech; Warrior.
- Existing private customer data, database contents, media originals, secrets and Google staff allowlist.
- Separate quote/configurator/accounting/email implementation owner. None of these tasks takes over that implementation. Task 3 records its integration status and prevents unfinished actions being represented as operational.
- Unrelated AmmoSync, TNGO TV, LOKD and engine owners and pauses.

## Access and data

Cloudflare login was renewed in this task; recheck with `wrangler whoami` when needed. Existing Worker secrets include `AUTH_SECRET`, `CUSTOM_NATION_ADMIN_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Do not copy secrets into Git, prompts or logs. Do not assume local environment files contain production credentials.

Preserve Google callback `https://custom-nation.zenas-capetown.workers.dev/auth/callback`, configured through `CUSTOM_NATION_GOOGLE_CALLBACK_PATH=/auth/callback`. Automated callback tests and live redirect pass; a real allowed/denied staff account test remains outstanding.

The original recovered editor was `scripts/cms-api-plugin.mjs`, a Vite development-only filesystem API; Task 1’s durable D1 CMS is now deployed. Private imported records are only in the original repair checkout's ignored `.local-data` and unchanged backup. New worktrees must use synthetic fixtures, not copy customer records. `data/cms-seed.json` contains editorial seed records; `data/workspace-seed.json` contains empty customer arrays. Published content now uses the durable publication projection, with source fallbacks suppressed for explicitly unpublished records. Anonymous publication access is blocked while Coming Soon is enabled.

## Parallel ownership contract

- Task 1 owns server APIs, staff auth, D1 migrations, staff/editor UI and content data-loading modules. It keeps current content field names and record shapes; it announces any required interface change before Task 2 depends on it.
- Task 2 owns informational copy, media, public presentational components and responsive styles. It does not edit staff auth, production APIs, migrations or deployment settings.
- Task 3 owns release scripts/configuration, independent acceptance tests, integration/conflicts, release reports and `src/lib/coming-soon-gate.ts`. It does not recreate either other task's implementation.
- Shared route loader wiring belongs to Task 1; public markup changes should be factored into Task 2's components. Agree on an exact file handoff before overlapping edits. Each task edits only its own worktree.
- Tasks 1 and 2 commit and push their own branches, update their own status file and give Task 3 exact commit SHAs. Do not push to `main` or deploy independently.
- Default-branch merges require explicit owner authorization if not already supplied for the exact merge. Do not reattempt a rejected merge by another route. Existing authority to deploy the same Worker persists.

## Validation baseline and finish line

Baseline: clean installation, TypeScript, Cloudflare build and dry run pass; 257 tests pass, four platform-document-only tests skip; lint has zero errors and 15 inherited warnings; production dependency audit has zero known vulnerabilities. Built homepage passes Chromium at 320/390/768/1440px; live mobile check passes. These checks did **not** verify the hidden full website or production CMS.

Full informational launch requires persistent staff editing that updates published pages without rebuilding; no private/draft leakage; accurate brand content and media; working mobile/navigation/contact routes; real staff login acceptance; and a recoverable release. Quote/account integrations must be clearly unavailable until their owner verifies them. Do not let an unfinished optional integration unnecessarily block an otherwise approved informational launch, and do not expose a false success flow.

## Evidence and backups

- Current: `docs/CLOUDFLARE-GATED-RELEASE-20260915.md` and companion JSON; evidence `.local-data/release-evidence/`.
- Historical baseline: `docs/CLOUDFLARE-RELEASE-20260915.md` and companion JSON.
- Evidence: `/srv/ammosync/workspaces/custom-nation/outputs/cloudflare-release-20260915/`.
- Source restoration: `docs/REPAIR-20260915.md`; historical instructions: `HANDOFF.md`, `docs/imported-handoff/APP-BUILDER-AGENTS.md`.
- Earlier reviewed content: `/srv/ammosync/workspaces/custom-nation/docs/BRAND-CONTENT-GAPS-20260910.md`, `docs/WEBSITE-COMPLETION-20260910.md`, `docs/brand-inventory.md` and `docs/asset-provenance.json` where present. Inspect before relying on stale claims.
- Drive folder: https://drive.google.com/drive/folders/1kBI4Xn33lliQFEm8QUPXr27s9HCT8P_U
- Historical baseline release report: https://drive.google.com/file/d/17qy3WiDMA5YNSeAxjEw6OTaWyGCitFV3/view
- Original handoff note: https://docs.google.com/document/d/1NHQNCId3p_BAewT4zHI_HhO6BS4RTLnTWEqXt72ec-0/edit
- Unchanged original archive: https://drive.google.com/file/d/1fakLZTMt9QZ8X3BTdZVkOr8XN0fWspSj/view
- That file is tar.gz, not ZIP: SHA-256 `44d8bf83bb6ae6152a0ec52d0f2c3343255780b26be1d6cf193a0e13309e57bb`. Local copy: `/srv/ammosync/workspaces/custom-nation/outputs/preview-repair-20260915/original-handoff-20260915.tar.gz`. Do not download/recover it again.
- Historical baseline source ZIP: `/srv/ammosync/workspaces/custom-nation/outputs/cloudflare-release-20260915/Custom-Nation-Cloudflare-Source-20260915.zip`; checksum beside it in `SHA256SUMS`. Full source/media also exist in the canonical repository.

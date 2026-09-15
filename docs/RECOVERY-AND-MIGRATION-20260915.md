# Custom Nation recovery and migration — 15 September 2026

Status: inventory complete. Dual Git checkouts identified. Homepage explainer source restored on `recover/original-plus-latest-20260915`. Combined staff-workspace merge is **not** finished. Production was **not** overwritten. Coming Soon remains **on**.

This document is not a claim that restoration is done.

## What was verified

Authenticated GitHub account: `zenascapetown-code`.

| Repository | Role | Last push |
| --- | --- | --- |
| https://github.com/zenascapetown-code/custom-nation-preview | **Latest private source.** Use this. | 15 Sep 2026 00:59 UTC |
| https://github.com/zenascapetown-code/custom-nation | Older Next.js / Sites tree. Do **not** treat as latest. Matches the rejected 8.5 MB ZIP. | 14 Sep 2026 21:46 UTC |

`codex/launch-release` **is on GitHub**. The user warning that it might be unpushed is resolved for this history:

| Ref | SHA | Meaning |
| --- | --- | --- |
| `codex/launch-release` tip | `06fd6c5ea38aec3dd5222cd911110bc889e7d4e4` | Recorded latest release documentation commit |
| Parent of that tip | `1aee238875aa42b94dcd2285e9e4b8b7d6408c82` | Recorded deployed application source |
| `codex/launch-handoffs` tip | `3abfe846059044837fadda84ef6b5fe1e1994e36` | Original combined staff workspace |
| Pre-explainer homepage | `6df7f11514a44d2470149b755cab9fe4a6b6dae2` | Seven-step explainer + video |
| Explainer replacement | `04a378117b5f8333916bd1a5a3f37fdef7e2206a` | Service-status copy; video removed from page |
| Staff workspace slash | `8442c87a8d51b43e7570a486e11766bd88ff92ec` | CMS/D1 connect; operations.tsx reduced to a stub |
| `main` | `d51669335d5b669ea34d08d1d9143744734ac805` | Earlier 14 Sep restore. Still has the large operations.tsx |
| Prior restore branch | `codex/restore-source-and-staff-access` @ `0a013c8c6504e9ccf7c87c275018b85fec94acd6` | PR #1 closed, not a substitute for launch-release |

Still confirm the VPS worktree has no extra unpushed commits:

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-release
git fetch origin
git status
git log --oneline origin/codex/launch-release..HEAD
```

## Exact removals and replacements

### 1. Staff workspace — `src/routes/operations.tsx`

Commit `8442c87` ("Connect staff editorial CMS and published pages to durable D1 storage").

| Revision | Size | What the page does |
| --- | --- | --- |
| `3abfe84` / `main` | 43,804 bytes (blob `a4213064`) | Overview, Website content, Quote requests, Deliveries, Documents, Clients, Settings. Loads `/api/workspace?view=staff`. |
| `8442c87` and `1aee238` / `06fd6c5` | 2,993 bytes (blob `a7b23110`) | Staff session check + `ContentManager` only. Other tabs show "This service is not connected". |

The sidebar in `src/components/portal-shell.tsx` on launch-release still lists the original tabs and adds a General enquiries link. The page implementation behind those tabs was replaced, not the shell labels.

`ContentManager` itself was not deleted. Durable D1 CMS wiring from `8442c87` onward is later work to keep.

### 2. Seven-step homepage explainer — `src/components/home-builder.tsx`

Commit `04a3781` ("Replace unavailable ordering promotion with service status").

| Revision | Presentation |
| --- | --- |
| `6df7f11` | "ORDER YOUR DREAM RIFLE IN 7 STEPS!", `/videos/builder-explainer.mp4`, CTA "Open the builder" → `/customise` |
| `04a3781` and launch-release tip | "COMING SOON.", video omitted, CTA "Service availability" |

Related navigation labels in `src/components/site-chrome.tsx` changed from "Build Your Rifle" to "Custom-build service".

This recovery branch restores the `6df7f11` explainer source. Public visitors still only see Coming Soon while `COMING_SOON_ONLY = true`.

### 3. Present files that are not publicly reachable

These files remain on launch-release and at `3abfe84` with the same `customise.tsx` blob (`ceae534c`):

- `src/routes/customise.tsx`
- `src/lib/rifle-builder.ts` (and related configurator modules)
- `public/videos/builder-explainer.mp4`

File presence is not the same as a public route. `src/lib/coming-soon-gate.ts` on launch-release:

- `COMING_SOON_ONLY = true` — public pages redirect to `/`
- Allowed exact paths: `/`, `/operations`, `/privacy` (and static / auth / api prefixes)
- `/account` is no longer on the Coming Soon allow-list
- `isUnavailableLaunchPath()` also blocks `/customise`, `/account` and `/experience` even if Coming Soon is later turned off

Do not flip those flags without a new owner instruction.

## Restoration assessment

Do **not** reset `codex/launch-release` to `3abfe84`. That would drop:

- durable D1 editorial CMS (`migrations/cms/0001_editorial.sql`, `server/editorial.ts`, published-content loaders)
- general enquiry form and staff inbox (`migrations/enquiries/`, `server/middleware/00-general-enquiries.ts`)
- reviewed brand/content integration from Task 2
- gated production release checks and staff session hardening

Recommended merge shape (still incomplete after this commit):

1. Keep `1aee238` / `06fd6c5` as the base.
2. Restore homepage explainer from `6df7f11` (done on this branch).
3. Keep `COMING_SOON_ONLY = true`.
4. Re-attach original operations panels from `3abfe84` beside current `ContentManager`, while keeping `/api/staff/session` and the enquiries link.
5. Treat quote / delivery / document / accounting panels as original UI that may need their `/api/workspace` and `/api/quote` backends. Those backends are not present under `server/` on launch-release. Do not fake live operational flows.
6. Leave `isUnavailableLaunchPath()` until the owner asks to reopen `/customise` or `/account`.

Surgical restore of `operations.tsx` from history, once reviewed on a VPS or laptop clone:

```bash
git checkout 3abfe846059044837fadda84ef6b5fe1e1994e36 -- src/routes/operations.tsx
```

Then reconcile staff session (`/api/staff/session`) with the restored workspace fetch (`/api/workspace?view=staff`). Do not commit that file until both compile and the Coming Soon gate is unchanged.

## Dual checkouts — original beside latest

On the VPS or a laptop. Do not checkout these SHAs inside the live production deploy directory.

```bash
mkdir -p ~/custom-nation-recovery && cd ~/custom-nation-recovery

git clone -b recover/original-plus-latest-20260915 \
  git@github.com:zenascapetown-code/custom-nation-preview.git latest-plus-recovery

git clone -b codex/launch-handoffs \
  git@github.com:zenascapetown-code/custom-nation-preview.git original-staff-3abfe84

# Frozen deployed source, documentation-only tip excluded
git clone -b codex/launch-release \
  git@github.com:zenascapetown-code/custom-nation-preview.git deployed-source-1aee238
cd deployed-source-1aee238 && git checkout 1aee238875aa42b94dcd2285e9e4b8b7d6408c82
```

HTTPS clone works the same if SSH keys are not set:

```bash
git clone -b recover/original-plus-latest-20260915 \
  https://github.com/zenascapetown-code/custom-nation-preview.git latest-plus-recovery
```

From the VPS bundle if GitHub is unavailable:

```bash
cd /srv/ammosync/workspaces/custom-nation/outputs/full-backup-20260915-handover
git clone preview-repository-all-refs.bundle ~/custom-nation-recovery/from-bundle
cd ~/custom-nation-recovery/from-bundle
git checkout 3abfe846059044837fadda84ef6b5fe1e1994e36   # original
# or: git checkout 1aee238875aa42b94dcd2285e9e4b8b7d6408c82  # deployed
```

## Portable hosting map

| Item | Value |
| --- | --- |
| App | TanStack Start + Vite + React 19 |
| Worker name | `custom-nation` |
| Preview URL | https://custom-nation.zenas-capetown.workers.dev |
| Cloudflare account | `d7000a5708fdeb67be6e21ee40e9105e` |
| D1 name / id | `custom-nation-d1` / `479d4c1b-432b-4491-ac74-c78428e83401` |
| Binding | `DB` |
| Deployed Worker version | `4cb79994-1c7e-475c-a028-2f9fd45de24e` at source `1aee238` |
| Application rollback version | `6299d2d8-27c1-451a-a9bb-8a55cac5f336` |
| Public domain | customnation.co.za — **not** switched |
| Staff sign-in | `/auth/staff` |
| Recorded Google callback | `/auth/callback` |
| Local dev | `npm ci --ignore-scripts && npm run dev` → http://127.0.0.1:8080 |
| Deploy command | `npm run build && npm run deploy` (`wrangler deploy --keep-vars`) |

Environment names only — values stay in the Worker dashboard / `.dev.vars`, never in Git:

- `AUTH_SECRET`
- `CUSTOM_NATION_ADMIN_EMAILS`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `CUSTOM_NATION_PUBLIC_ORIGIN`
- `CUSTOM_NATION_GOOGLE_CALLBACK_PATH`
- optional `CUSTOM_NATION_DATA_DIR` (default `.local-data`)

`.gitignore` already excludes `.env*`, `.dev.vars*`, `.local-data/`, `src/lib/workspace-ledger.json`, `src/lib/qbo-tokens.json`.

Never push `production-d1.sql` or any database dump to GitHub.

## VPS backup transfer

This environment cannot SSH to `/srv/ammosync`. The 15 Sep 04:12 SAST handover directory is only on the VPS:

`/srv/ammosync/workspaces/custom-nation/outputs/full-backup-20260915-handover/`

Source recovery does **not** require the 4.3 GB `full-workspace.tar.gz` first. Prefer:

1. GitHub `custom-nation-preview` (already has original + latest trees)
2. `preview-repository-all-refs.bundle`
3. `original-source-before-changes.tar.gz`
4. `source-before-explainer-replacement.tar.gz`
5. `SHA256SUMS`
6. `production-d1.sql` — local encrypted disk or private Drive only, never GitHub

From a laptop:

```bash
HOST=USER@YOUR-VPS
SRC=/srv/ammosync/workspaces/custom-nation/outputs/full-backup-20260915-handover
DEST=~/custom-nation-handover-20260915
mkdir -p "$DEST"
scp "$HOST:$SRC/SHA256SUMS" "$DEST/"
scp "$HOST:$SRC/preview-repository-all-refs.bundle" "$DEST/"
scp "$HOST:$SRC/original-source-before-changes.tar.gz" "$DEST/"
scp "$HOST:$SRC/source-before-explainer-replacement.tar.gz" "$DEST/"
# keep the SQL dump off git remotes
scp "$HOST:$SRC/production-d1.sql" "$DEST/"
cd "$DEST" && sha256sum -c SHA256SUMS
```

rsync equivalent:

```bash
rsync -avP --progress \
  --exclude full-workspace.tar.gz \
  "$HOST:$SRC/" "$DEST/"
```

Copy `full-workspace.tar.gz` only if media/build caches are required.

Google Drive already has an earlier 122 MB handoff archive (`1fakLZTMt9QZ8X3BTdZVkOr8XN0fWspSj`). That file is older than launch-release. Do not treat it as the latest project.

## What this branch changed

- Restored `src/components/home-builder.tsx` from `6df7f11`.
- Added this document and `.env.example`.
- Did not change `COMING_SOON_ONLY`.
- Did not overwrite `codex/launch-release`, `main`, or the live Worker.
- Did not copy original `operations.tsx` onto this branch yet (needs API reconciliation).

## Owner decisions still required

1. Confirm VPS `launch-release` has no unpushed commits beyond `06fd6c5`.
2. Approve or reject re-attaching original operations panels.
3. Approve or reject restoring "Build Your Rifle" navigation labels (source labels on launch-release still say "Custom-build service").
4. Keep Coming Soon on until an explicit instruction to open the site.
5. Do not merge this branch to `main` or deploy it without that instruction.

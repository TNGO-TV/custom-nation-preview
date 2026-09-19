# Custom Nation — LIVE launch-now (agents)

Locked rules for every future agent. Do not weaken these without Jonathan saying so in writing.

## 1. LIVE site = this tree only

- **Repo:** `zenascapetown-code/custom-nation-preview` (this checkout)
- **Branch:** `recover/launch-now-20260915-evening`
- **VPS path:** `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- **Deploy ONLY from here** unless Jonathan says otherwise.
- Cloudflare Worker: `custom-nation`. Build with Nitro Cloudflare preset; deploy `.output/server/wrangler.json` with `--keep-vars`.

## 2. vinext `custom-nation` is NOT live

- `zenascapetown-code/custom-nation` (vinext / App Router) is **not** the live Worker.
- Do **not** merge, cherry-pick path-for-path, or deploy that repo over this TanStack/src tree.
- Reference intent from vinext PRs is fine; port by hand into `src/routes`, `src/components`, `src/styles`.

## 3. Coming Soon stays ON

- `COMING_SOON_ONLY` in `src/lib/coming-soon-gate.ts` stays `true` until Jonathan explicitly says release / turn the gate off.
- Do not set Coming Soon off for demos, previews, or “just this deploy”.

## 4. No public formula strip

- Never show public shoppers: duty %, ad valorem %, VAT %, margin multiplier, or a step-by-step “how the price is built” walkthrough.
- Public `/usa` and public pricing cards: purpose / sourcing copy + optional **single** indicative total only.
- Calculator intent: off-catalogue + USA feeds path — not a rate card for shoppers.
- Math may stay server-side / in staff CMS (`StaffLandedCost`, rate JSON). Staff desk may show locked rates; public must not.

## 5. Brand houses must survive every deploy

- Do not wipe IBI, Hardy, Grayboe, VOERE, ARC, or MDT cutouts / house photography in a deploy.
- Preserve brand routes, house components, and `public/images` assets already on this tree.

## 6. One milestone → checkpoint → STOP

- One milestone, write `CHECKPOINT.md`, then STOP.
- No parallel Cloud Agents on the same job.
- Do not start the next milestone until Jonathan (or the owning agent handoff) says so.

## 7. Never print secrets

- No API tokens, wrangler OAuth, Cloudflare keys, `.env`, session cookies, or private keys in logs, commits, PR bodies, or chat.
- Prefer box `CLOUDFLARE_API_TOKEN` for deploy when VPS wrangler OAuth is expired; never echo the value.

## Structure note

This is TanStack Router + `src/` (`src/routes/usa.tsx`, `src/components/usa-page.tsx`, `src/styles/usa-launch.css`), not the vinext App Router layout.

## Historical

Earlier handoff notes and the cream/ink/red design brief still apply. Original platform-specific docs may live under `docs/imported-handoff/`; their sandbox assumptions do not override the locked rules above.

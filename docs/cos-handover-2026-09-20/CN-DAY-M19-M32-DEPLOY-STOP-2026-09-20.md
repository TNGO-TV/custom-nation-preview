# CN DAY M19–M32 DEPLOY STOP — 2026-09-20

**Status:** LIVE. Jonathan DIRECT ORDER executed. CoS usage park overruled.
**When:** Sun Sep 20, 2026 ~10:01 AM PT (deploy ~17:01 UTC)
**Actor:** Grok Bot (box) via SSH to VPS launch-now workspace

## Deploy tip

| Field | Value |
|-------|--------|
| Branch | `recover/launch-now-20260915-evening` |
| HEAD SHA | `4e4308d5f2b260073722747f8326015fe36b9e44` (`4e4308d`) |
| Tip message | `fix(configurator): Lone Peak Fuzion house JPEG not cutout` |
| Path | `/srv/ammosync/workspaces/custom-nation/work/launch-now` |
| Gate | `COMING_SOON_ONLY = true` in `src/lib/coming-soon-gate.ts` — **kept ON** |
| Worker name | `custom-nation` |
| Worker Version ID | `92b56491-8c36-4c35-a672-cd9936ef90ba` |
| Workers.dev | https://custom-nation.zenas-capetown.workers.dev |
| Live origin | https://customnation.co.za |

## What was done

1. `git fetch` + status — on recover, up to date with origin, HEAD `4e4308d` (M32 tip).
2. Confirmed `export const COMING_SOON_ONLY = true` — proceed (no abort).
3. `npm run build && npm run deploy` on VPS with box `CLOUDFLARE_API_TOKEN` (not echoed).
4. Captured Worker version ID above.
5. Smoke LIVE on `https://customnation.co.za` — all pass (below).
6. Did **not**: vinext, Cursor CA, public formula, invent Specials/MDT kit, un-quarantine IBI BLACKBG.

## Smoke LIVE (customnation.co.za)

| Check | Result |
|-------|--------|
| `GET /` | **200** — `<title>Coming soon \| Custom Nation</title>` (Coming Soon ON) |
| `GET /brands/arc` | **307** → `/brands/american-rifle-company` |
| `GET /brands/american-rifle-company` | **200** — title `American Rifle Company \| Custom Nation`; visible house assets are JPEGs (`xylo-lifestyle.jpg`, `american-rifle-company-coup-de-grace-custom-nation.jpg`, `american-rifle-company-xylo-custom-nation.jpg`); **no** cutout PNGs under `/brands/arc/` (logo PNG only) |
| `GET /customise` | **200** — title `Build Your Rifle \| Custom Nation` |

## Quarantine / constraints held

- `public/images/configurator/ibi-carbon-barrels.png.BLACKBG_QUARANTINE` still present; no live `ibi-carbon-barrels.png` restored.
- Untracked local assets (Falcon JPEGs, ARC xylo `*.png` cutouts, workspace stamp) were **not** committed or deployed as intentional content changes — deploy was from current recover tip build only.
- Coming Soon stays ON. No FullHome reveal.

## STOP

**Do not continue CN day work past this STOP without a new Jonathan/CoS order.**

STOP path: `/workspace/ammosync-checkpoints/new-chats/CN-DAY-M19-M32-DEPLOY-STOP-2026-09-20.md`

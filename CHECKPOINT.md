# Checkpoint — CN M12: FullHome audit + leftover cleanup

Updated 19 September 2026.

## LIVE pointer

- Repo: `zenascapetown-code/custom-nation-preview`
- Branch for this work: `cursor/cn-m12-homepage-house-bb09` → `recover/launch-now-20260915-evening`
- VPS (CoS deploys later): `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- Domain: customnation.co.za
- See **AGENTS.md** for locked rules.

## Audit (do not rebuild)

The open homepage is **already in this repo**. Jonathan did not restore it. Coming Soon is a splash that covers it.

`63feb49` (`Houses: IBI, Hardy, Grayboe, VOERE cutouts, ARC Xylo hero, MDT.`) is the house commit on this branch. FullHome on that SHA and on HEAD is the same structure:

1. Hero — “Custom Nation. Built on excellence.”
2. Brand strips — exclusive houses
3. SA–USA band
4. Specials (if any)
5. Builder
6. News desk (latest three)
7. Closing — “Build a rifle.”

`src/routes/index.tsx` still does `COMING_SOON_ONLY ? <ComingSoonHome /> : <FullHome />`. The splash is only a cover. First-pass M12 copy/nav rewrites of that splash were reverted.

Paint matching studio is not in this tree (no route, no house CTA). Why Choose Us / “latest trends” are already off FullHome.

## News

FullHome `NewsSidebar` already reads `usePublishedContent().articles`. On the Worker, `server/public-content.ts` overlays published Operations → News articles. File seed articles are the fallback.

Public `/news` is **not** on the Coming Soon allow-list. It stays redirected until the house opens. Ops CMS still saves and publishes.

## Gate

`COMING_SOON_ONLY = true`. This milestone did not touch the flag.

**To reveal FullHome publicly: flip `COMING_SOON_ONLY` to false — CoS/Jonathan only.**

That single flip also opens `/news` with the rest of the house. Do not add `/news` to the allow-list as a half-open preview unless he asks. More notes in `docs/GO-LIVE.md`.

## STOP

One milestone done. Do not merge, deploy, or flip the gate until Jonathan (or CoS) says so.

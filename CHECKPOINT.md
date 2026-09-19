# Checkpoint — CN M16: FullHome house cleanup

Updated 19 September 2026.

## LIVE pointer

- Repo: `zenascapetown-code/custom-nation-preview`
- Branch for this work: `cursor/fullhome-house-cleanup-1d33` → `recover/launch-now-20260915-evening`
- VPS (CoS deploys later): `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- Domain: customnation.co.za
- See **AGENTS.md** for locked rules.

## What changed

Homepage only. `/customise` and `/brands` houses were left alone.

1. **News** — one `news-home` band. BKFC-level hierarchy, not a clone: full-width 16:9 featured visual with cream type on an ink shade, then two equal supporting frames. Ops-wired `usePublishedContent().articles.slice(0, 3)` stays. Public `/news` stays gated.
2. **Photos** — fixed `16 / 10` wells on houses, specials and news thumbs; featured news is `16 / 9`; builder is `3 / 2`. Field JPEGs cover; PNG/SVG marks and cutouts contain. Missing files fall back to the mark or an empty cream well so the grid does not collapse.
3. **House energy** — cream / ink / red. Brand tiles are photo + origin + name. News is not a white WordPress card.

Hero is unchanged. `COMING_SOON_ONLY` is still `true`.

## Honest assets

Same class of problem as the configurator:

- HST news thumb is the A30 catalogue PNG, not a field still.
- MDT home tile is the SVG wordmark — no media kit on this tree.
- IBI strip uses the wide Deuce banner.
- Hardy / VOERE / HST mapped lead JPEGs are not in this GitHub checkout (`hardy-rifle-hybrid-hero-custom-nation.jpg`, `voere-action-days-custom-nation.jpg`, `hst-field-hero-custom-nation.jpg`). The well stays; the mark shows if the JPEG 404s.

## Gate

`COMING_SOON_ONLY = true`. This milestone did not touch the flag.

**To reveal FullHome publicly: flip `COMING_SOON_ONLY` to false — CoS/Jonathan only.**

## STOP

Draft PR only. Do not merge, deploy, or flip the gate.

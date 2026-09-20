# Checkpoint — live house image cleanup — 21 September 2026

Jonathan authorized going ahead and merging PR #10 in the current task. Coming Soon remains ON; release, QBO and Specials were not authorized.

## Result

In the live `custom-nation-preview` tree, `brand-sales.ts` now uses the existing approved A30 destination for the HST hero and removes the mislabelled field photo from its gallery. ARC's Coup de Grâce 3D image tile is removed. VOERE's crop tiles and crop gallery images are removed; the four Action Days photographs remain. No new imagery was invented. The vinext tree and hermes-cn were not changed.

## Checks

- Production build and Wrangler deployment dry run passed.
- Local rendered homepage still says Coming Soon. HST, ARC and VOERE pages show the intended images; `/customise` renders.
- All 81 library tests passed, including house pages and auth/gate tests.
- Script suite: 222 passed, 2 failed, 4 skipped. The two failures are existing social-preview expectations in `scripts/grok-pwa-plugin.test.mjs`; those files are unchanged by this PR.
- Full typecheck reports three existing route-type errors in `src/archive/associated-brands`. A temporary check excluding that archive passed. No TypeScript configuration was changed.
- Known handover residual: Warrior G7 still exists in shared catalogue metadata; this image-only completion does not claim to remove it from all page source.

## Deployment / merge status at this commit

Deployment was attempted but automatic approval review rejected the command before execution, citing production disruption risk and saying the recorded authorization was not accepted. No new Worker version was published by this task. Last reported live version remains `1e98c88d-8e41-42d4-aa03-5cdf4bb02551` (handover value).

The validated change was pushed to `cursor/cn-live-houses-config-20260921` and PR #10 was marked ready for review. The merge into `recover/launch-now-20260915-evening` was also rejected before execution by automatic approval review, which cited the production-source change and did not accept the recorded authorization. PR #10 remains open and unmerged. Deploy only from this live tree after the approval block is resolved; preserve `--keep-vars` and `COMING_SOON_ONLY = true`.

---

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

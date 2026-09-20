# CN-DAY M32 STOP — Lone Peak Fuzion house JPEG

**Date:** 2026-09-20 (PT)  
**Branch:** `recover/launch-now-20260915-evening`  
**VPS:** `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
**SHA:** `4e4308d5f2b260073722747f8326015fe36b9e44` (`4e4308d`)  
**Parent:** M31 `6892480` (TriggerTech Diamond)

## Done

- Confirmed HEAD was M31 `6892480`; `COMING_SOON_ONLY = true` (untouched).
- House path (existing only): `public/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg` (PNG bytes, 600×600; `.jpg` path kept).
- Rewired catalogue product `lone-peak-fuzion` from `/images/configurator/lone-peak-fuzion-razor.png` → house JPEG above; alt/width/height updated.
- Added brand-media map entry for that path.
- `rifle-builder` already house-wired for Lone Peak / Fuzion — no change.
- **Skipped** `lone-peak-razor` — no dedicated house shot (still cutout PNG).
- Build OK. Commit + push to origin. **No deploy. Coming Soon not flipped.**
- IBI `ibi-carbon-barrels.png.BLACKBG_QUARANTINE` untouched.
- Smoke: `http://127.0.0.1:8081/customise` → HTTP 200; house path present for Fuzion; razor cutout still referenced (intentional skip).

## Commit

```
fix(configurator): Lone Peak Fuzion house JPEG not cutout
```

## Paths touched

- `src/lib/catalogue-data.json`
- `src/components/brand-media-data.json`

## Leftovers (need real photos — do not invent)

- **Lone Peak Razor** — still configurator cutout; no dedicated house JPEG.
- **Warrior** (e.g. G7 comp) — needs real house photography.
- **IBI** — BLACKBG quarantine stays; need clean house shots (not invent / not un-quarantine).
- **MDT** — still needs real photos / media kit.

## HOLD

- Do **not** flip `COMING_SOON_ONLY`.
- Do **not** deploy (CoS).
- Park after this SAFE milestone — no M33+.

# CN-DAY M31 — TriggerTech Diamond house JPEG (STOP)

**Date:** 2026-09-20 (PT)
**SHA:** `6892480` (`6892480ba5c0ac87f1c79c2b353dbbb2852dae1c`)
**Parent:** M30 `8e42b5a` (HST A30 house)
**Branch:** `recover/launch-now-20260915-evening` (pushed)
**Gate:** `COMING_SOON_ONLY = true` (not flipped)
**Deploy:** HOLD (not deployed)
**IBI quarantine:** untouched (`ibi-carbon-barrels.png.BLACKBG_QUARANTINE` still present, untracked)

## Shipped
- `triggertech-diamond` catalogue product image: `/images/configurator/triggertech-diamond.png` → `/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg` (757×1327)
- brand-media map **added** (cutout key was absent); alt/width/height set
- rifle-builder already house-wired (unchanged)
- Files: `src/lib/catalogue-data.json`, `src/components/brand-media-data.json` only

## Smoke
- Local preview `http://127.0.0.1:8081/customise` → 200
- House path → 200 (997934 bytes)
- Cutout PNG still on disk (200) but catalogue chunk no longer points at it
- Build embeds house path in catalogue chunk (`catalogue-B37l0zhf.js`)

## Leftover `/images/configurator/*.png` catalogue refs
| slug | brand | path | house match? |
|------|-------|------|--------------|
| warrior-g7-comp | Warrior | warrior-g7-comp.png | NO house photo (logo/cutout only) — needs photo work |
| ibi-stainless-barrels | IBI | ibi-stainless-barrels.png | NO safe product house match (workshop/HMB/rimfire only; do not invent) |
| ibi-carbon-barrels | IBI | ibi-carbon-barrels.png | QUARANTINE — do not un-quarantine |
| ibi-barrelled-actions | IBI | ibi-barrelled-actions.png | partial — HMB action shot ≠ generic barrelled-actions; do not invent |
| lone-peak-fuzion | Lone Peak | lone-peak-fuzion-razor.png | YES — `associated/lone-peak-fuzion-custom-nation.jpg` |
| lone-peak-razor | Lone Peak | lone-peak-fuzion-razor.png | NO dedicated Razor house shot; do not reuse Fuzion as Razor |

## Recommend next
1. Lone Peak Fuzion only (leave Razor until dedicated photo)
2. Warrior / IBI: capture or source real house photography — do not invent; leave IBI carbon quarantined

## STOP
No deploy. Coming Soon stays ON. No Cursor CA. No vinext. IBI BLACKBG stays quarantined.

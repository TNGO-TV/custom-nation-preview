# CN-DAY M30 — HST A30 house JPEG (STOP)

**Date:** 2026-09-20 (PT)
**SHA:** `8e42b5a` (`8e42b5ae075c6acca10454ac45352899cd22a508`)
**Parent:** M29 `95ac6fd` (Terminus house)
**Branch:** `recover/launch-now-20260915-evening` (pushed)
**Gate:** `COMING_SOON_ONLY = true` (not flipped)
**Deploy:** HOLD (not deployed)
**IBI quarantine:** untouched (`ibi-carbon-barrels.png.BLACKBG_QUARANTINE` still present, untracked)

## Shipped
- `hst-a30` catalogue product image: `/images/configurator/hst-a30.png` → `/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg` (1216×648)
- brand-media map key replaced (cutout → house JPEG); alt/width/height updated
- rifle-builder already house-wired (unchanged)
- Files: `src/lib/catalogue-data.json`, `src/components/brand-media-data.json` only

## Smoke
- Local preview `http://127.0.0.1:8081/customise` → 200
- House JPEG → 200
- Cutout PNG still on disk (200) but catalogue/brand-media no longer point at it
- Build embeds house path in catalogue chunk

## Leftover `/images/configurator/*.png` catalogue refs
| slug | brand | path | house match? |
|------|-------|------|--------------|
| warrior-g7-comp | Warrior | warrior-g7-comp.png | NO house photo (logo/cutout only) — needs photo work |
| triggertech-diamond | TriggerTech | triggertech-diamond.png | YES — `associated/triggertech-diamond-custom-nation.jpg` |
| ibi-stainless-barrels | IBI | ibi-stainless-barrels.png | NO safe product house match (workshop/HMB/rimfire only; do not invent) |
| ibi-carbon-barrels | IBI | ibi-carbon-barrels.png | QUARANTINE — do not un-quarantine |
| ibi-barrelled-actions | IBI | ibi-barrelled-actions.png | partial — HMB action shot ≠ generic barrelled-actions; do not invent |
| lone-peak-fuzion | Lone Peak | lone-peak-fuzion-razor.png | YES — `associated/lone-peak-fuzion-custom-nation.jpg` |
| lone-peak-razor | Lone Peak | lone-peak-fuzion-razor.png | NO dedicated Razor house shot; do not reuse Fuzion as Razor |

## Recommend next
1. TriggerTech Diamond (1:1 house)
2. Lone Peak Fuzion only (leave Razor until dedicated photo)
3. Warrior / IBI: capture or source real house photography — do not invent; leave IBI carbon quarantined

## STOP
No deploy. Coming Soon stays ON. No Cursor CA. No vinext. IBI BLACKBG stays quarantined.

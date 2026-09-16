# Custom Nation continue from 16 Sep 2026 morning handover

VPS checkout: /srv/ammosync/workspaces/custom-nation/work/launch-now  
GitHub: zenascapetown-code/custom-nation-preview  
Branch: recover/launch-now-20260915-evening  
Last file-copy commit to treat as the save: 915354b (Why Choose Us, stand board, SA–USA homepage override, builder heading). Later commits on the same branch are this handoff pack only (5d97085, 6242c45).  
Worker: custom-nation  
Origin: https://customnation.co.za  
Backup: /srv/ammosync/workspaces/custom-nation/outputs/handoff-20260916-morning/  
Notes: HANDOFF-20260916-MORNING.md, INCIDENT-REPORT-20260916.md, HANDOFF-20260916-CLAUDE-PACK.md  
Drive drop: https://drive.google.com/drive/folders/1ev343B05v7z38kTaOKoIeB0qotF0KFxo  
Map: src/lib/photo-drop.json

Do not rebuild from a starter. Do not put secrets or D1 in GitHub.

## Live at last check (origin, before a confirmed npm run deploy of 915354b)

- Homepage gate off (full site).
- /customise Build Your Rifle.
- /operations quotes + QuickBooks (staff).
- /usa pipeline page. Copy on /usa moved toward direct access / rulebook. Catalogue feed still Opening Soon.
- Client Login belongs in the header. Staff login belongs in the footer only.
- Brand routes exist: /brands/hardy /grayboe /voere /american-rifle-company /international-barrels /hst-mechanik /falcon-optics /brands/associated.

## Not finished on origin at last check

- Why Choose Us still the 7 / 9 / SA count block (file copy restores trends / quality / no price war).
- Know where you stand still CMS checkpoint paragraphs (file copy is a two-column contrast board, not a journey diagram).
- Homepage SA–USA band still D1 “internative / details being confirmed”.
- Grayboe live still names Ryan McMillan (file copy has Ryan off).
- HST live still old machine-shop line (file copy is first time in South Africa).
- HST A30 dest JPEG 404 (Drive file is AVIF).
- Builder option photos matching colour chips not verified.
- Mobile / laptop / desktop card alignment not verified.

## Deploy

Never `npx wrangler deploy`. Root wrangler.jsonc has no assets directory.

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git pull --ff-only origin recover/launch-now-20260915-evening
npm run build
npm run deploy
```

## Next

Ship the 03:30 notes onto origin. Convert A30 AVIF to jpg. Wire dest photographs that already sit on the box. Kill leftover CMS story when salesFor(slug) exists. Colour-match builder photos. Check breakpoints.

WhatsApp OTP and live USA distributor feed later.

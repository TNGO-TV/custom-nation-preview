# Custom Nation continue from 18 Sep 2026 evening handover

Worker: custom-nation  
Origin: https://customnation.co.za  
Preview worker: https://custom-nation.zenas-capetown.workers.dev  
GitHub: zenascapetown-code/custom-nation-preview  
Branch: recover/launch-now-20260915-evening  
HEAD at this handoff: **ab90a17** — `Coming Soon gate back on.`  
VPS checkout: `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
Backup (16 Sep morning pack): `/srv/ammosync/workspaces/custom-nation/outputs/handoff-20260916-morning/`  
Prior notes: `HANDOFF-20260916-MORNING.md`, `INCIDENT-REPORT-20260916.md`, `HANDOFF-20260916-CLAUDE-PACK.md`  
Drive drop: https://drive.google.com/drive/folders/1ev343B05v7z38kTaOKoIeB0qotF0KFxo  
Map: `src/lib/photo-drop.json`

Do **not** rebuild from a starter. Do **not** put secrets or D1 in GitHub. Do **not** run `npx wrangler deploy`.

---

## Live at last confirmed deploy (16 Sep ~20:06 UTC / 22:06 SAST)

Worker version after owner deploy: `bcdd4d94-9cf2-42ca-9b60-c433649b1e55`

**Coming Soon is ON.** Flag: `COMING_SOON_ONLY = true` in `src/lib/coming-soon-gate.ts`.

Public `/` is the holding page: cream type on the field still, “Custom Nation. Built on excellence.”, copy “Reach the team while the public pages finish.”, **Build a rifle** + **SA → USA**, email / phone / Instagram.

Work pages stay reachable behind the gate:

| Path | Role |
| --- | --- |
| `/customise` | Build Your Rifle |
| `/operations` | Staff CMS, quotes, QuickBooks |
| `/usa` | SA–USA pipeline |
| `/brands/hardy` `/grayboe` `/international-barrels` `/american-rifle-company` `/voere` `/hst-mechanik` `/falcon-optics` | Exclusive house pages |
| `/brands/associated` | Associated makers, one page |
| `/account` | Client login |
| `/calculator` | Allowed |

Staff login stays in the **footer**. Client Login belongs in the header when the house is open.

To open the house later: set `COMING_SOON_ONLY` to `false`, then `npm run build && npm run deploy`.

---

## Wake the VPS (Windows PowerShell)

```powershell
ssh -t ammosync@dev "cd /srv/ammosync/workspaces/custom-nation/work/launch-now && exec bash -l"
```

Prompt must read:

`ammosync@dev:/srv/ammosync/workspaces/custom-nation/work/launch-now$`

If it reads `ammosync@dev:~$` you are in home. `cd` first. Never `ssh root@dev`. Never type `ammosync` as a command after login.

---

## Deploy only

Root `wrangler.jsonc` has no assets directory. `npx wrangler deploy` uploads HTML, not `.output/public` photographs.

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git pull origin recover/launch-now-20260915-evening
git log -1 --oneline
grep COMING_SOON_ONLY src/lib/coming-soon-gate.ts
npm run build && npm run deploy
```

Expect HEAD `ab90a17` (or later on this branch) and `COMING_SOON_ONLY = true` until the owner says otherwise.

---

## What shipped 16 Sep (after the morning handoff)

Homepage (when the gate is off — `FullHome`):

1. Hero: **Custom Nation. Built on excellence.** Cream type on a dark field still (Grayboe Halo).
2. Exclusive brands: **two-up strips** — photo, brief (manufacturer tagline), logo, **Meet {house}**.
3. SA–USA: *Our product feeds are live from the USA. Fair priced, less wait time, and the only direct sales pipeline between South Africa and the USA.*
4. News: latest **three** on the homepage. Full list on `/news`. Written in **Operations → News**. Drafts stay off the public site. D1 published articles overlay file seeds; empty D1 falls back to `src/lib/news-data.json`.

Exclusive brand pages (`src/routes/brands_.$slug.tsx` + `src/lib/brand-sales.ts`):

- Cinematic field hero, cream type, one red CTA.
- Official **manufacturer taglines are compulsory**.
- Photography + factory film (Hardy and Grayboe have the library).
- Product tiles: **uniform 4:3**, contain on cream. Name + line only.
- **No “Add to a build”** next to the red button.
- Associated page: same strip as exclusive, button to the **official website**. Line: we can get them, they are available.

Key files:

| File | Why |
| --- | --- |
| `src/lib/coming-soon-gate.ts` | Gate |
| `src/components/full-home.tsx` | Open homepage |
| `src/components/coming-soon-home.tsx` | Holding page |
| `src/lib/brand-sales.ts` | House taglines, models, galleries, films |
| `src/lib/brand-house.ts` | Lead stills for strips |
| `src/lib/associated-sales.ts` | Associated briefs + official URLs |
| `src/routes/brands_.$slug.tsx` | Exclusive template |
| `src/routes/brands_.associated.tsx` | Associated template |
| `src/styles/brand-content.css` | House layout |
| `src/lib/photo-drop.json` | Drive → dest map |
| `server/public-content.ts` | Files for the house; D1 **news only** |

---

## Copy rules (owner, 16 Sep)

- **Taglines stay theirs.** Hardy “Precision-crafted hunting rifles.” Grayboe “The people’s riflestock.” IBI “When winning matters.” ARC “Dispatching the competition.” (not “an independent American shop”). VOERE “Tradition, technology, future.” HST “We don’t just talk about precision — we deliver it.” Falcon “Built to compete.”
- **Do not skim or crop manufacturer websites for images.** Drive folder is the artwork drop.
- Grayboe is **six lines** (Halo, Core, Flagstaff, Eagle, Phoenix 2, Trekker), not Flagstaff only.
- Hardy is **four rifles**, not Hybrid only.
- No Pretoria-town positioning. This site is Custom Nation central command. Branches come later.
- No 18-month / negativity headlines.
- Cream / ink / red. Not a black site. Hero type on a dark still is **cream or white**.

---

## Photos

Drive folder `1ev343B05v7z38kTaOKoIeB0qotF0KFxo`. Pull with `confirm=t`:

`https://drive.google.com/uc?export=download&id=FILEID&confirm=t`

Without `confirm=t` you get ~915KB HTML named `.jpg`. AVIF dests sniff as `ftypavif` — convert before serving as JPEG.

Dest JPEGs are **not** in GitHub on purpose. They live on the VPS under `public/images/brand-photography/`. A GitHub-only clone will 404 those files.

Associated product stills already mapped: Lone Peak, Terminus, TriggerTech. Faxon, Warrior, Borden, CRB, Proof, Lothar still need **product** shots in that same folder (logos are already in `public/images/brands/`).

ARC Drive dest for Coup de Grâce is a **1920×1920 square crop**. Homepage / range uses `/images/collection/arc-coup-de-grace.png` (1920×1080) so the tile matches the 4:3 grid.

VOERE strip uses Action Days field still, not a rifle on white.

HST A30 JPEG was the 16 Sep 404; dests were later converted on the box. Confirm A30 still 200 after any fresh pull.

---

## D1 / CMS leftover

Public pages read **files** for brands and homepage. News can overlay from Operations. If origin shows old CMS lines (Ryan McMillan, “initiative / details being confirmed”, 7/9/SA Why Choose Us), the worker JS is stale **or** D1 is still winning a field that should be file-backed. Fix: `salesFor(slug)` wins on exclusive pages; homepage USA copy is in `src/lib/homepage.ts`. Do not “fix” by seeding more D1 onto the public house.

---

## Remaining (owner still said no public upload of the open house)

- Colour-matched builder photos vs chips.
- Associated product stills for the six houses that only have logos.
- Eagle / Trekker stills (Grayboe cards reuse Halo timber / Flagstaff black).
- Kill any leftover D1 story on Grayboe / HST / homepage if it reappears after deploy.
- Alignment pass on laptop / tablet / phone once the gate is off.
- WhatsApp OTP and live USA distributor feed: later.
- Owner will paste remaining copy and images manually if Drive mapping stalls.

---

## Owner VPS deploy loop (copy this into the next chat)

```
Custom Nation continue from 18 Sep 2026 evening handover.
VPS checkout: /srv/ammosync/workspaces/custom-nation/work/launch-now
GitHub: zenascapetown-code/custom-nation-preview
Branch: recover/launch-now-20260915-evening (commit ab90a17).
Read: HANDOFF-20260918-EVENING.md
Coming Soon is ON. Deploy only: npm run build && npm run deploy
Do not use npx wrangler deploy. Do not rebuild from a starter. Do not put secrets or D1 in GitHub.
Photos: Drive folder 1ev343B05v7z38kTaOKoIeB0qotF0KFxo via photo-drop.json with confirm=t.
Work pages live behind the gate: /customise, /operations, /usa, exclusive brand pages + /brands/associated.
```

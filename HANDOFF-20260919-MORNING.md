# Custom Nation continue from 19 Sep 2026 morning handover

Worker: custom-nation  
Origin: https://customnation.co.za  
Preview worker: https://custom-nation.zenas-capetown.workers.dev  
GitHub: zenascapetown-code/custom-nation-preview  
Branch: recover/launch-now-20260915-evening  
Last **committed** HEAD: **80e6079** — `Eagle field still, Faxon and Warrior product shots, colour-matched Grayboe chips.`  
This session’s house work is **uncommitted** on the same branch.  
VPS checkout: `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
Prior notes: `HANDOFF-20260918-EVENING.md`, `HANDOFF-20260918-NIGHT.md`  
Drive drop: https://drive.google.com/drive/folders/1ev343B05v7z38kTaOKoIeB0qotF0KFxo  
Map: `src/lib/photo-drop.json`

Do **not** rebuild from a starter. Do **not** put secrets or D1 in GitHub. Do **not** run `npx wrangler deploy`.  
Owner (19 Sep ~03:56 SAST): **“No where near live ready.”** Coming Soon stays **ON**. Do not go live. Do not deploy unless the owner asks.

---

## Live vs this workspace

**customnation.co.za is the old Coming Soon splash.** Confirmed by the owner in browser at 03:49 SAST 19 Sep:

- Cream type on the field still
- “Custom Nation. Built on excellence.”
- Brands listed: Hardy, Grayboe, IBI, American Rifle Company, VOERE, HST Mechanik and Falcon (**no MDT**)
- Buttons: **Build a rifle** + **SA → USA** (no Our Brands)
- No IBI Deuce hero, no Hardy house, no VOERE cutouts, no MDT page

This overnight session never reached origin. Cloudflare auth was not available from the Grok sandbox (`wrangler whoami` = not authenticated). VPS deploy did not run.

**Coming Soon is ON.** `COMING_SOON_ONLY = true` in `src/lib/coming-soon-gate.ts`.  
It was flipped **false** briefly so the owner could see `FullHome`, then set **true** again when they said it was not live-ready.

Work pages stay allowed behind the gate: `/customise`, `/operations`, `/usa`, `/brands` (including MDT), `/brands/associated`, `/account`, `/specials`, `/calculator`.

---

## What this session built (uncommitted)

Owner copy and photos for exclusive houses. Layout is **cream / ink / red**. Not a black site.

### IBI Precision Systems — `/brands/international-barrels`

Dedicated `IbiHouse` (`src/components/ibi-house.tsx`, `src/lib/ibi-house.ts`).

- Cinematic **Deuce 2.0** hero from owner file `IBI-Deuce-Hero.jpeg` → `public/images/ibi/deuce-hero.jpg` (2000×800 banner). Caption: Deuce 2.0 in an MDT chassis.
- Workshop / open photo: `IBI-Precison-Systems-Hero.jpeg` → `public/images/ibi/workshop-actions.jpg`.
- Tabs: Rimfire barrels, Centrefire barrels, Bolt actions (owner copy).
- Bolt actions: Deuce nitride + satin, HMB nitride + satin. Black knocked to transparent, cream wells. Dest: `public/images/ibi/deuce-nitride.png`, `deuce-satin.png`, `hmb-nitride.png`, `hmb-satin.png`.

### Hardy Rifle — `/brands/hardy`

Dedicated `HardyHouse`. Premium hero from Hardy Media kit Drive still **2Q7A9555** (resized, not scraped from hardy.com). Hybrid + three Project X rows, factory / Class Hardy video slots as specified.

### Grayboe — `/brands/grayboe`

Dedicated `GrayboeHouse`. Flagstaff, Phoenix 2, Halo, The Core. UMC copy. Colour chips. Link to specials for full builds. (Started previous session; still uncommitted.)

### VOERE — `/brands/voere`

Generic house template + `house-voere` CSS. Rifle JPEGs on white were rejected by the owner. Backgrounds knocked out; cream wells; `object-fit: contain`. Dest folder `public/images/voere/` (lbw-hunter, hunter-deluxe, victor-3, victor-3-rimfire, x5, x3, m2, alpha). First gallery tile is still the Action Days field still.

### American Rifle Company — `/brands/american-rifle-company`

Owner hero `American-Rifle-Company-Full-Build-Hero.png` → `public/images/arc/xylo-full-build.jpg`. Cinematic uses that full-build still.

### MDT — `/brands/mdt` (new exclusive)

Added because they hold the line at good dealer pricing. Catalogue `relationship: exclusive`, `sortOrder: 7`.

- `MdtHouse`: LSS GEN3 explained as a six-step chassis (action inlet → interface → buttstock → grip → forend → quote). Range they actually hold from the **Feb 2025 dealer book**: ACC Elite, Premier Gen 2, HNT26, XRS, ESS, ORYX / Field Stock, CRBN, earlier LSS.
- **No dealer prices on the site.** Spreadsheet `MDT_Dealer_Feb25.xlsx` is confidential; do not commit it; do not publish EX VAT or SRP.
- **No MDT product photos in Drive.** Opener is an Arial **MDT** SVG (`public/images/brands/mdt.svg`) on cream. Pairing still is the IBI Deuce hero (honest caption).
- Owner must drop an MDT media kit + official logo before this page is fit to show.

Coming Soon lead copy in **this workspace** lists MDT and uses buttons **The brands** + **Build a rifle**. That is **not** what origin shows.

---

## Photo / responsive work (owner still unhappy)

Owner: Canada overlapping the logo; heroes and product shots cropping “as they wish”; “amateur hour”; “not just the heroes, all the photos.”

Attempted 19 Sep ~03:25–03:46:

- Below 900px: overlay header becomes a **solid bar**. Cinematic **photo then copy** (copy not on the mark).
- Product / rifle / action / stock stills: **contain** on cream, height auto. Stop `object-fit: cover` filling a 72svh hole with a 2.5:1 banner.
- Field leads (Hardy 3:2, VOERE Action Days) may still cover at 16:9 / 3:2.

**Owner had not signed this off.** They went to bed calling the site not live-ready. Treat photos as **still broken** until they walk phone, iPad, and desktop themselves.

`src/styles/brand-content.css` was **accidentally overwritten twice** this session and reconstructed from git + a large house-CSS append. Diff is ~650 lines. Next agent: do **not** replace the whole file. Append or patch only.

---

## Key files this session

| File | Why |
| --- | --- |
| `src/lib/coming-soon-gate.ts` | Gate. Must stay `true`. |
| `src/components/ibi-house.tsx` + `src/lib/ibi-house.ts` | IBI house |
| `src/components/hardy-house.tsx` + `src/lib/hardy-house.ts` | Hardy house |
| `src/components/grayboe-house.tsx` + `src/lib/grayboe-house.ts` | Grayboe house |
| `src/components/mdt-house.tsx` + `src/lib/mdt-house.ts` | MDT house |
| `src/routes/brands_.$slug.tsx` | Routes those four houses; others stay generic cinematic |
| `src/lib/brand-sales.ts` | Taglines, models, IBI/ARC/VOERE/MDT galleries |
| `src/lib/brand-house.ts` | Lead stills |
| `src/lib/catalogue-data.json` | MDT exclusive entry |
| `src/styles/brand-content.css` | House + cinematic stack + contain wells |
| `src/styles/globals.css` | Overlay header → relative under 900px |
| `src/components/coming-soon-home.tsx` | MDT in the list; The brands + Build a rifle |
| `src/components/site-chrome.tsx` | Coming Soon header nav (Our Brands, Build, SA-USA, Client login) |
| `public/images/ibi/` `voere/` `arc/` `brands/mdt.svg` | Session assets. **Untracked.** Commit with the house code if the owner wants them on the VPS. |

Do **not** commit: `artifacts/`, `attachments/`, `screenshots/`, `MDT_Dealer_Feb25.xlsx`, secrets, D1.

---

## Copy rules (still in force)

- Manufacturer taglines stay theirs.
- Do not skim manufacturer websites for original photography. Drive folder only, `confirm=t`.
- No Pretoria-town positioning. No 18-month / negativity headlines.
- Cream / ink / red. Hero type on a dark still is cream or white.
- No “Add to a build” beside the red house CTA.
- Grayboe four for Custom Nation: Flagstaff, Halo, Core, Phoenix 2 (UMC). Eagle/Trekker exist at grayboe.com but are not the CN Grayboe page set unless the owner says otherwise.
- Hardy is four rifles: Hybrid, Project X, Project X Hunter, Project X Carbon Hunter.

---

## Photos / Drive

Folder `1ev343B05v7z38kTaOKoIeB0qotF0KFxo`. Pull with `confirm=t`:

`https://drive.google.com/uc?export=download&id=FILEID&confirm=t`

Dest JPEGs under `public/images/brand-photography/` stay **off GitHub**. A GitHub-only clone 404s them until `node scripts/pull-photos.mjs` on the VPS.

**Still missing**

- MDT media kit and official logo (Drive search for “MDT” only hit the dealer xlsx + Mad Rhino PDFs).
- Trekker still (reuses Flagstaff black).
- Associated product shots: Borden, CRB, Proof, Lothar (logos only).
- Owner will paste remaining copy and images if Drive mapping stalls.

Owner-uploaded this session (already processed into `public/images/`):

- IBI Deuce hero, IBI workshop, Deuce 2.0 nitride/satin, HMB nitride/satin
- ARC Xylo full-build hero

---

## Deploy (only when the owner asks)

Root `wrangler.jsonc` has no assets directory. `npx wrangler deploy` uploads HTML, not photographs.

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
# commit / pull this session first or the VPS will not have the houses
git status -sb
git log -1 --oneline
grep COMING_SOON_ONLY src/lib/coming-soon-gate.ts
node scripts/pull-photos.mjs
npm run build && npm run deploy
```

Expect `COMING_SOON_ONLY = true` until the owner says go live (`docs/GO-LIVE.md`).

Grok sandbox cannot deploy (no Cloudflare login). Use the VPS.

---

## Owner VPS wake (Windows PowerShell)

```powershell
ssh -t ammosync@dev "cd /srv/ammosync/workspaces/custom-nation/work/launch-now && exec bash -l"
```

Prompt must read `ammosync@dev:/srv/ammosync/workspaces/custom-nation/work/launch-now$`.  
Never `ssh root@dev`. Never type `ammosync` as a command after login.

---

## Quality bar the owner set this session

These are not optional:

1. No cropped rifles. Product stills contain on cream. Show the whole gun.
2. No origin line sitting on the Custom Nation logo. Phone / iPad: solid header, photo, then copy.
3. No plucked white JPEGs for VOERE (or anyone). Knock the background or use a real cutout.
4. Heroes must match the photograph. A 2.5:1 Deuce banner is not a 72svh cover crop.
5. Do not publish dealer prices.
6. Speak plain English to the owner. Do not dump codes or paths unless they ask.

---

## Still open (do not call this launch)

- Owner walk-through of **every** house on phone, iPad, desktop. Photos are not signed off.
- MDT photography + official mark.
- Full homepage (`FullHome`) brand strips: contain vs crop still looks uneven. Owner saw it, said not live-ready.
- Commit + VPS pull of this session (houses + `public/images/ibi|voere|arc` + MDT svg).
- Origin Coming Soon still has the old two buttons (Build / SA-USA) and no MDT.
- Associated logos-only houses.
- WhatsApp OTP and live USA distributor feed: later.
- Alignment / spacing pass. Owner called spacing “all over the place” more than once.

---

## Prompt for the next chat

```
Custom Nation continue from 19 Sep 2026 morning handover.
VPS checkout: /srv/ammosync/workspaces/custom-nation/work/launch-now
GitHub: zenascapetown-code/custom-nation-preview
Branch: recover/launch-now-20260915-evening (committed HEAD 80e6079; house work may still be uncommitted).
Read: HANDOFF-20260919-MORNING.md
Coming Soon is ON. Owner said not live-ready. Do not go live. Deploy only if asked: npm run build && npm run deploy
Do not use npx wrangler deploy. Do not rebuild from a starter. Do not put secrets or D1 in GitHub.
Photos: Drive folder 1ev343B05v7z38kTaOKoIeB0qotF0KFxo via photo-drop.json with confirm=t.
Work pages behind the gate: /customise, /operations, /usa, exclusive houses + /brands/associated.
Houses in this session: IBI, Hardy, Grayboe, VOERE cutouts, ARC Xylo hero, MDT page (no MDT photos yet).
Speak English. Fix photos so they contain. Do not crop rifles.
```

# Custom Nation — handoff 15 September 2026

**Owner:** Zenas / Custom Nation (Pty) Ltd  
**Public site:** coming soon (gate on)  
**Live stack:** TanStack Start + Vite (`src/`)  
**App Builder project:** `01a0a1b7-dfd9-7e21-8a91-b0f56e5ca691`  
**GitHub:** https://github.com/zenascapetown-code/custom-nation-preview  
**Drive zip:** Custom Nation → Handoff 2026-09-15

This is the working storefront for customnation.co.za. Finish copy and photography in Operations, then flip the Coming Soon switch.

---

## What the public sees now

Coming Soon landing only.

- `/` → Coming Soon (logo, Pretoria contact, Instagram)
- `/brands`, `/usa`, `/specials`, `/customise`, `/news` → 307 to `/`
- `/operations` stays open so you can finish the CMS
- `/account` stays open for the client portal
- `/privacy` stays open

**To open the full site:** set `COMING_SOON_ONLY` to `false` in `src/lib/coming-soon-gate.ts` and publish.

---

## Palette (do not change)

| Token | Hex | Use |
|---|---|---|
| Cream | `#f9f8f5` | Page background |
| Ink | `#1a201d` | Text, header |
| Red | `#ad322c` | Accent, rules, primary buttons |

No black theme. No `#111` product cards. Pricing stays off the public pages — quoted later, backend only.

---

## What is built

### Site chrome
Homepage, brands directory, associated brands, specials, builder, SA–USA, news, contact, about, operations, client portal, Coming Soon.

Homepage **Why choose us** (order matters):

1. 1000 barrels, barrelled actions & rifles approved  
2. 30 days for delivery (aiming for 14 once import permits are steady)  
3. 4 year US export permit  
4. 3 continents  
5. 2 dedicated FFL approved entities  
6. 0 middlemen — last on purpose  

### Exclusive brand pages (same shell)

Each of these is `/brands/{slug}` and uses one template:

| Order | Slug | Name |
|---|---|---|
| 1 | `american-rifle-company` | American Rifle Company |
| 2 | `hardy` | Hardy Rifle |
| 3 | `grayboe` | Grayboe |
| 4 | `international-barrels` | IBI Precision Systems |
| 5 | `voere` | VOERE |
| 6 | `hst-mechanik` | HST Mechanik |
| 7 | `falcon-optics` | Falcon Optical Systems |

Slots on every exclusive page: hero, manufacturer copy, five photographs, collection, optional film. Empty slots stay visible until filled. Film is optional — add none and that section stays off the page. Extra films: **Add a film**.

Associated brands share `/brands/associated`. They do not get their own page.

The Hardy wholesale catalogue dump is **off** the public brand page. Do not put NZD prices on the frontend.

### SA–USA pipeline

`/usa` is a CMS shell. Every heading, step, landed-cost card and product-slot count is editable. Leave cards/steps empty if you are not ready.

---

## How you finish the work (CMS)

Open **Operations → Website content**.

| Tab | What to fill |
|---|---|
| **Pages → Homepage** | Hero, brands intro, client-experience copy, home SA–USA band, closing line |
| **Pages → SA–USA pipeline** | Page title, path steps (add/remove), landed-cost cards (optional), product slot count, contact copy |
| **Brands** | Exclusive: headline, story, hero image, five photo slots, films. Relationship = exclusive or associated |
| **Products** | Collection items. Price 0 = quoted later |
| **Specials** | Packages. Price 0 = quoted later |
| **News** | Articles |
| **Configurator** | Rifle builder groups/options |

Save draft, then **Publish**. Publish writes:

- `src/lib/cms-ledger.json` — all drafts + published records  
- `src/lib/catalogue-data.json` — brands, products, specials, configurator  
- `src/lib/homepage-data.json` — homepage copy  
- `src/lib/usa-data.json` — SA–USA copy  
- `src/lib/news-data.json` — news  

Photography: paste image addresses into the brand hero / five slots. Media already on the site lives in `public/images/`. More originals are in Google Drive under **Custom Nation**.

---

## Two code trees — only one is live

| Path | What it is |
|---|---|
| `src/` | **Live app.** TanStack Start, Vite, port 8080. Finish here. |
| `custom-nation/` | Older Next.js / Cloudflare Sites copy. Do not treat as the preview. |

---

## Run it

```bash
npm install
npm run dev     # http://127.0.0.1:8080
```

---

## Key files

```
src/routes/index.tsx              Coming Soon vs full home
src/lib/coming-soon-gate.ts       Public gate (ON)
src/routes/brands_.$slug.tsx      Exclusive brand shell
src/components/brand-editorial.tsx  Photo slots + optional films
src/components/usa-page.tsx       SA–USA shell
src/lib/usa.ts + usa-data.json    SA–USA copy
src/components/full-home.tsx      Full homepage (hidden while gated)
src/components/content-manager.tsx CMS UI
src/styles/globals.css            Site tokens
src/styles/brand-content.css      Brand + Coming Soon + Why choose us
src/routes/__root.tsx             Stylesheet + Coming Soon redirects
```

Stylesheet must be loaded as `/src/styles.css?direct` (real CSS).

---

## Honest leftovers (do these yourself)

1. Fill exclusive brand heroes, five photographs, and optional films from Drive media.  
2. Write SA–USA copy in Pages → SA–USA pipeline.  
3. Confirm homepage copy in Pages → Homepage.  
4. Collection products and specials: names and photos only; no public prices.  
5. When copy is ready, `COMING_SOON_ONLY = false`.  
6. Production auth for Operations is Google staff emails (`CUSTOM_NATION_ADMIN_EMAILS`). The Vite preview Operations tab is ungated. Lock that before public launch.  
7. QuickBooks / PaymentCo / US ingest were scoped later — not finished in this preview.

---

## Save locations

| Copy | Where |
|---|---|
| This sandbox | `/workspace` |
| App Builder project | `01a0a1b7-dfd9-7e21-8a91-b0f56e5ca691` |
| GitHub | https://github.com/zenascapetown-code/custom-nation-preview |
| Google Drive zip + this note | Custom Nation → Handoff 2026-09-15 |

Media originals stay in Drive (Grayboe / Hardy folders). Site-ready files are in `public/images/` (in the Drive zip).

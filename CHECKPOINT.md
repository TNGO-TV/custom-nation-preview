# Checkpoint — CMS v2, Operations 6-Screen Rebuild, Store Cart/Checkout, TNGO Player & SA–USA 500k-SKU RIG — 6 December 2026

- **Branch:** `codex/cms-operations-store-rebuild` (branched from `origin/grok/launch-20261007`, merged `origin/store-m1`, ported `origin/seo-gsc-fixes`). Ready for review / PR into `grok/launch-20261007`; **not merged, not deployed**.
- **SEO & Legal Terms:**
  - GSC redirects + `www`/HTTP → `https://customnation.co.za` canonicalisation, `/terms-of-use` → `/terms` 301, 53-char homepage title.
  - Verbatim 5-point Order & Import Acknowledgment (`src/lib/order-terms.ts`, `src/content/legal/terms-and-conditions.md`), mandatory checkbox on quote acceptance and Store checkout.
- **Database & Workspace Migration (D1):**
  - Migrations `0013`–`0015` (normalised Operations tables, encrypted licensing vault, CMS v2 content/media/videos/syndication, Store cart & orders).
  - `server/workspace-migration.ts` + CLI (`scripts/migrate-workspace.mjs`): idempotent migration from `cn_workspace_state` with backup preservation (`cn_workspace_state` and `cn_workspace_backup_20261014` untouched).
- **Operations (`/operations`) 6-screen rebuild:**
  - Opens on Inbox (`src/components/operations/*`): Inbox, Clients, Orders & Quotes, Store & Prices, Content (CMS Studio), Settings.
  - Encrypted licensing document vault (`server/licensing-vault.ts`): AES-256-GCM at rest; download and post-issue purge strictly restricted to `secure@customnation.co.za`.
  - Client portal upgraded with 5-point terms acknowledgment on quote acceptance, licensing uploads, and EFT bank details shown only to signed-in clients.
- **Store (hidden from public, staff preview only):**
  - Individual components across 8 shelves (`store-m1`), plus Cart drawer/page (`/store/cart`), Checkout (`/store/checkout`) with 5-point terms checkbox, and tax-inclusive EFT invoice (`INV-ST-...`, `tax_cents = 0`).
  - Public `/store` remains plain 404; absent from `robots.txt`, sitemaps, and public HTML/JS bundles.
- **CMS v2 & Studio (`server/cms-v2.ts`, `src/components/cms/*`):**
  - Full D1 CMS with Draft/Publish/Archive, `?preview=1` draft preview banner, media library, syndication feeds, and overlays wired into Homepage, Brand houses, News articles, SA–USA, Terms, Privacy, and Hotspot banners.
- **TNGO TV Shoppable Video Player (`src/components/tngo-player.tsx`):**
  - Mounted on Homepage, Brand pages (`brand:<slug>`), and News articles (`news:<slug>`); never exposes public `/store` links while Store is hidden (`storeVisible={false}`).
- **SA–USA (`/usa`) 500k-SKU RIG Upgrade:**
  - `/v1/rig/search?limit=40`, Arizona & Las Vegas FFLs, export licences approved in USA/Canada/Europe, SAPS Registry & SAPS 271 copy, client-side brand/category/availability filters, no distributor counts, no public formula strip.
- **Whole-Branch Code Review Fixes (4 Critical + 3 Important resolved, regression-tested in `scripts/review-fixes.test.mjs`):**
  - Enforced server-side `termsAccepted === true` on `accept-quote` in `server/quote-api.ts`, synced relational `cn_orders` / `cn_documents` / `cn_order_journeys` with legacy workspace across `quote-api.ts` and `operations-api.ts`, and rendered relational `orders` & `orderJourneys` in `src/components/client-portal.tsx`.
  - Fixed TNGO Player quote requests to post to `/api/quote` (instead of non-existent `/api/quote-requests`).
  - Allowed `/api/store/cart` & `/api/store/checkout` through `scripts/staff-access.mjs` (origin-checked on writes) so `handleStoreApi` returns `404` while hidden, and merged pre-login guest carts (`x-cn-cart-key`) into authenticated client carts on sign-in.
  - Replaced hard `DELETE FROM store_products` with soft-archive (`active = 0`, `archived_at` set, plus `restore`) and relabelled UI to Archive product.
  - Isolated `/store/cart` & `/store/checkout` heads via dynamic `store-seo.ts` imports (verified zero `"Custom Nation Store"` strings in public `index-*.js`) and added `useStoreCartEnabled()` so Add-to-Cart stays active once `/store` launches.
  - Added `src/lib/cms-normalizers.ts` to normalize CMS Studio Hotspot Editor & Special (`priceZar` → `priceCents`) payloads, support Homepage `heroTitle` + `introduction`, overlay full `cmsBrands` / `cmsGoCustom` / `cmsPages.about` / `cmsPages.contact`, and protect Jonathan's verbatim 5-point Order & Import Acknowledgment on `/terms`.
  - Added `src/lib/specials-loader.ts` so CMS-only `/specials/:slug` routes resolve on SSR and included published CMS v2 specials in `/sitemap.xml`.
- **Verification:**
  - `npm run typecheck`: exit 0
  - `npm run lint`: exit 0 (0 errors, 22 pre-existing warnings)
  - `npm test`: exit 0 — 131/131 + 142/147 (5 pre-existing skipped) + 145/145 = **418 passed, 0 failed**
  - `npm run build`: exit 0
  - `npm run deploy:check` (dry-run): exit 0
  - Audits clean: zero `"Custom Nation Store"` in main public bundle, no `/store` in `robots.txt`/sitemap, `COMING_SOON_ONLY` untouched (`false`), licensing vault restricted to `secure@customnation.co.za`, no banned copy, no secrets.

---

# Checkpoint — Store milestone 1 (hidden, staff preview) — 25 November 2026

- **Store built, still invisible.** `/store`, `/store/<shelf>`, `/store/<shelf>/<slug>` are a 404 for the public and open for signed-in staff (`STAFF_PREVIEW_ONLY`, unchanged). The store read API (`/api/store/products…`) answers 404 without staff too. No store link anywhere in the public header, footer or sitemap; robots `Disallow: /store`; every store page `noindex, nofollow` (meta + `x-robots-tag`). BreadcrumbList only; no Product/Offer schema.
- **Data:** `migrations/cms/0012_store_products.sql` — `store_products` (one ZAR price in cents, NULL = Get Quote; specs/images as ordered JSON; drafts by default; `updated_by` audit) and a one-row `store_settings` (hero photo, alt, intro). **Not applied to the live D1.** Until it is, reads are empty and staff writes say the migration is missing.
- **API:** `server/store-api.ts` (wired in `custom-nation-access.ts`, dev mirror in `cms-api-plugin.mjs` on a local SQLite double). Staff: list incl. drafts, create, update, publish/unpublish, delete, reorder, attach photo, hero/intro. Validates slug, shelf, price ≥ 0 or blank, lengths, same-site photos only, and refuses VAT/stock/licence/"price on request" copy. Rate limited.
- **Shelves:** one constant `STORE_SHELVES` in `src/lib/store.ts`: Rifles, Actions, Barrels, Barreled actions, Stocks & chassis, Triggers, Optics, Mounts & rings, Suppressors, Accessories.
- **Pages** (Figma "Store — DESIGN v1"): lifestyle hero (staff-set; neutral panel until Jonathan supplies one), sticky instant search + Brand/Shelf/Sort, one slider per shelf (count, arrows, swipe, keys, scroll-snap), shelf view grouped by brand + "New in", product page with gallery, one price or Get Quote (existing `/api/quote`, sign-in via `SignInLink`/`useClientSession`), Ask on WhatsApp, key specs, related items; no-results and empty states. Add to cart renders disabled ("Cart coming soon") in staff preview only — milestone 2 wires it.
- **Operations → Store** tab: list by shelf, live/draft, search, drag or arrow reorder, editor (specs, photos with alt text, price blank = Get Quote, Preview link incl. drafts), hero + intro.
- **Review fixes (same day):**
  - **No store in public page source.** Route loaders/heads ship with the main bundle, so the store routes now load `@/lib/store`, `store-loader` and `store-seo` with `await import()` inside their loaders. Store SEO strings moved from `public-seo.ts` (shipped with every page) to `src/lib/store-seo.ts`. Store chunks get neutral file names (`assets/s-[hash]`, `vite.config.ts`). Proven on the built Worker (wrangler dev, local D1): `/`, `/usa`, `/specials` and a 404 have no store modulepreload, no "store" in the HTML, and none of their preloaded JS has store copy. Only the route paths (`/store…` in the route tree) and the existing gate list remain, as for any hidden route. A source test walks the static imports from `__root` and every public route.
  - **Store pages and store API: always `private, no-store`** (plus `x-robots-tag`), never in the shared edge cache — `scripts/store-cache.test.mjs` runs the real middleware.
  - **`?preview=…` no longer redirects.** The product route passes the search through unchanged: public gets a plain 404, the staff Preview link opens the draft with no extra hop.
  - Delivery/collection choice wording is refused by the banned-copy guard; Home/End keys on sliders and the gallery; 44px targets on breadcrumbs, chips, "Clear all" and card titles; red hover uses the site's `#8d2824`; Related items band on cream.
- **Checks:** typecheck 0, lint 0 errors, `npm test` 102 + 130 (5 skipped) + 136 pass, build passes, `wrangler deploy --dry-run` passes. Pre-existing `public-seo.test.mjs` failure fixed (static `public/robots.txt` was missing `Disallow: /store`).
- Pre-existing, not changed: site header overflows by ~22px at 1024px wide on every page; dev `/api/auth/me` and `/api/workspace` 500 without a local workspace ledger.

- **Second review fixes (25 Nov):** banned-copy guard now catches any delivery/collection/shipping/courier choice, "Shipping options", "Pay on collection", "Stock: 3" and lower-case VAT. robots.txt no longer names /store while it is hidden (it 404s for the public and staff pages are noindex). A public /store 404 now carries exactly the same headers as any other 404; the store's `private, no-store` and `x-robots-tag` apply to staff responses only.

## Figma updates needed

- **Operations → Store tab** has no frame yet (product list, editor, hero settings).
- Header "Store" link and footer EXPLORE "Store" are **not** built (the store stays hidden until launch).
- "PROPOSED SHELF" tags and the proposal note removed (Jonathan approved the four extra shelves); shelf order follows the approved list (Rifles first), not the frame's Optics-first order.
- Sort default is **Featured** (staff order from Operations), with Newest, Price low/high, Name A–Z; the frame shows "Sort: Newest".
- Mobile filter row: Brand / Shelf / Sort chips (no separate "Filters" button, as there are no other filters).
- Search bar has a clear (×) button once text is typed (as on the no-results frame); a search term shows as a "Search: …" chip under "Showing:".
- Landing breadcrumb is the orientation strip ("STORE · shelves…"); it lists only shelves with products.
- Arrows are 44px (frame 42px) for touch targets.
- Get Quote product page includes the newsletter band (the frame omits it; the standard frame has it).
- Get Quote opens an inline quote panel (quantity, note, sign-in gate) under the button — no frame yet.
- Empty states: "The shelves are being filled" (no products) and "Nothing on this shelf yet" — no frames yet.
- "View item" button on priced cards for the public once the store launches before the cart exists (staff preview shows the disabled Add to cart).

# Checkpoint — Site mail through Cloudflare Email Sending — 25 November 2026

- **customnation.co.za onboarded to Cloudflare Email Sending** (25 Nov 2026). Cloudflare added only `cf-bounce` MX/SPF/DKIM records; the root MX (`mx1.tld-mx.com`, domains.co.za inbox), root SPF and DMARC (`p=none`) are unchanged. Account is on Workers Paid (3,000 emails/month included).
- **`server/mailer.ts`** sends every site email (sign-in codes, quote mail, staff alerts, USA purchase orders) through the `EMAIL` binding as **Custom Nation <sales@customnation.co.za>**, reply-to sales@ (replies land in the domains.co.za inbox). If Cloudflare refuses, it falls back to the Hostinger mailbox (jonathan@tervory.tech) while Email Sending is in beta.
- `wrangler.jsonc`: `send_email` binding `EMAIL`, allowed sender sales@customnation.co.za only.
- USA purchase orders still go only to accounts@customnation.co.za.
- Test: `scripts/mailer-cloudflare.test.mjs`.

# Checkpoint — Technical SEO: blank-page cache bug, permanent redirects, real 404 — 25 November 2026

- **Blank-page bug fixed.** The Worker cached HEAD responses (no body), so one HEAD request (uptime checks, link previews, crawlers) made a public page blank for everyone, Google included, for ~2 minutes. Now only GET pages are cached, and never an empty body (`server/middleware/custom-nation-access.ts`).
- **Old Google URLs** (/CONNECT/, /Optics/, /Barreled-Actions/, /Precision-Actions/, /IBI-Barrelled-Actions/, /Quote-IBI-Barrelled-Action/, /Quote-American-Rifle-Co/) now 301 to their new pages (any case) instead of 307 → 404.
- **Trailing slashes** 301 instead of the router's temporary 307.
- **/specials/<unknown>** is a real 404 instead of a 200 "not on the list" page.
- Not changed (owner decisions): business address (code says Pretoria, brief says Cape Town), titles/H1s and brand copy rewrites (visible → Figma first).

## Figma updates needed

- None (no visible change).



# Checkpoint — Sign-in fixes — 25 November 2026

- **Sign in over the page.** Every quote form's "Sign in" link now opens a sign-in dialog over the page (`SignInDialog` in `src/components/client-auth.tsx`, mounted once in `__root.tsx`). The client keeps their place and every choice; the dialog closes itself once they can request quotes (email + WhatsApp). New tab / no JS falls back to `/account?next=…`.
- **/account** has the site header and footer, opens on **Sign in** (Register is one tap), and returns the client to `?next=` (same-site paths only, `src/lib/safe-next.ts`) once confirmed.
- **Returning client on the register form** is switched to Sign in with their email kept (no dead-end "already has an account").
- **Code screen** tells clients to check spam/Promotions for the email from Custom Nation.
- **Fairer limits**: code requests 30/hour per connection (was 12; a shop or mobile network shares one address), code checks 60/hour; per-email (5/hour) and per-number limits unchanged.
- Owner to-dos (not code): send codes from an @customnation.co.za mailbox (currently jonathan@tervory.tech); add Turnstile keys to switch on the bot check.

## Figma updates needed

- New frame: **Sign-in dialog** over a page (desktop + mobile full-screen): register, sign in, code (with spam help), WhatsApp steps.
- **/account** frame: site header + footer; opens on Sign in with "New to Custom Nation? Register here".

# Checkpoint — Odoo removed from Custom Nation; Slack #cn-quotes; prices in D1 — 3 November 2026

- **Odoo is gone from the code.** Deleted `server/odoo-cn.ts`, `src/lib/odoo-build-match.ts`, the CRM and matrix APIs (`/api/crm/*`, `/api/matrix/*`), the CRM tab, `scripts/cn-odoo-matrix-sync.py` and the `docs/CN-ODOO-*` notes. The `CN_ODOO_API_KEY` Worker secret was deleted on 3 Nov 2026. Older notes below that mention Odoo are history only.
- **Mail**: every site email goes straight through the Hostinger mailbox. No second path.
- **Enquiries**: saved in Operations → Enquiries, staff email, and a Slack #cn-quotes post.
- **Newsletter**: saved in D1 (`cn_newsletter_signups`) plus a staff email for new sign-ups. No 503.
- **Sign-up**: saved as a client in Operations plus the sign-up staff email.
- **Quotes**: staff email + Slack #cn-quotes + client confirmation. Staff mark the quote "quoted"; when the client accepts, an on-site invoice (`INV-<ref>`) is added to their Documents (tax % and due days in Settings), the journey opens, sales@ is emailed and Slack is told. `send-to-odoo` answers 410. Old `odoo.*` outbox jobs are marked blocked.
- **Prices**: Operations → Prices writes the D1 `prices` table (code, name, ZAR sales price, optional shop shelf, versioned in `price_history`). `/api/usa/prices` and `/api/go-custom/prices` read it and never 503; no row means "Price on request". `/api/prices` is staff-only. Migration `0011` adds the `shelf` column; the Worker also adds it itself if it is missing.
- **Slack**: `server/slack.ts` posts to the `CN_SLACK_QUOTES_WEBHOOK` secret (a Slack incoming webhook for #cn-quotes). Without the secret it does nothing. Once it is set, retire the "CN new quote Slack alert" routine so quotes are not posted twice.
- `COMING_SOON_ONLY` untouched (false, site live).

# Checkpoint — WhatsApp OTP template name = sign_up_otp — 26 October 2026

- Live Meta WABA has AUTHENTICATION template **sign_up_otp** (language `en`), not `cn_login_code`. Worker `WHATSAPP_OTP_TEMPLATE` must be `sign_up_otp`.
- Quote-ready UTILITY template remains **cn_quote_ready** (`en`).
- Repo cleanup: `scripts/whatsapp-template.mjs` default + comments/tests no longer say `cn_login_code` / fake `cn_code`.

# Checkpoint — Hotspot form contrast + homepage band spacing — 26 October 2026

- **Critical fix**: Featured MDT / Grayboe `GoCustomCardBand` forms were cream text on white. Root cause: `--hb-*` tokens are defined on `.hb-page`, but the homepage is `.public-home`, so `var(--hb-ink)` on `.gc-copy` resolved to nothing and the dark panel vanished. Dropdowns stayed readable because their colours are hardcoded.
- **Fix**: supply the house tokens on `.home-feature-hotspots`, add CSS fallbacks in `go-custom.css` (`var(--hb-ink, #242722)` etc.), and paint `.gc-band.is-build` dark. Specials / brand pages (already `.hb-page`) unchanged in look.
- **Spacing**: featured hotspot band now has top/bottom padding (72/56 desktop, tighter on small screens) and a gap between MDT and Grayboe; In the News gets explicit 96px top + bottom (Figma 614:492).
- **Journey map**: nudged US SUPPLIER / PHOENIX / OR TAMBO / DEALER / DREAM RIFLE stop positions so middle-anchored labels stay inside the viewBox (US SUPPLIER was clipping to "S SUPPLIER"). Kept the owner-accepted NEW ZEALAND viewBox widening from #152.
- **Checks**: typecheck clean; local preview screenshots of MDT + Grayboe forms show dark panel + readable cream text; news padding computed 96px/96px.
- Branch `fix-hotspot-form-contrast` → PR into `grok/launch-20261007`. Not merged, not deployed. `COMING_SOON_ONLY` untouched.

## Figma updates needed

- Homepage v2 (614:154): keep full build quote forms under Featured MDT / Grayboe on the dark ink panel (not white).
- Journey map: align stop label positions with the live SVG so US SUPPLIER and the SA cluster do not clip.

# Checkpoint — Code clean-up — 26 October 2026

- **~12,400 lines removed, no visual change.** Branch `cleanup-20261026`.
- **Template scaffolding gone**: unused Better Auth / PGlite / Postgres dev stack (`src/lib/auth`, `src/lib/db.ts`, `migrations/auth`, migrate / check-auth / app-env scripts, two dev-only Vite plugins). Live sign-in is `server/client-auth-api.ts` + D1, unchanged.
- **Dead code gone**: 5 unmounted brand components, 48 unused exports/helpers, `env.server.ts`, brand-media JSON.
- **42 unused packages** (135 with their dependencies) out of package.json and the lockfile; no kept package changed version.
- **Unused CSS**: ~1,560 rules / ~161 KB across 14 files; computed styles and page heights identical on 32 routes × 1440/390.
- **Fix — hotspot banners**: pin links with `#anchors` (since #140) were rejected, so the homepage Featured MDT/Grayboe banners and the brand/Specials pins never rendered. One lowercase anchor is now allowed; `?`, `..`, `//` still blocked.
- **Fix — stale pages after deploy**: the Worker's cached HTML is keyed per build, so a deploy never serves old HTML pointing at deleted CSS/JS.
- **Checks**: typecheck 0 errors (first time), lint 0 errors, `npm test` 294 pass / 0 fail (3 skipped need a running site), production build passes.
- Stale tests updated to the live site (Coming Soon off, homepage v2, SEO in public-seo.ts). No owner-rule assertion weakened.
- **Every hotspot banner has the full build quote form under it** (owner, 26 Oct): homepage Featured MDT/Grayboe, Specials (5), MDT (3), Grayboe, ARC — one shared `BuildHotspot` block (`src/components/build-hotspot.tsx`). No prices.
- **Homepage green contact strip removed** (owner, 26 Oct): it doubled the footer, which already carries email and phone.
- **Not changed (owner decision)**: QuickBooks code still wired into Operations; Grok preview bridge and PWA install page kept; `COMING_SOON_ONLY` untouched.

## Figma updates needed

- Homepage v2 (614:154): remove the green "Your next connection starts here" contact strip; add the full build quote form under Featured MDT and Featured Grayboe.
- MDT, Grayboe and ARC brand frames: add the full build quote form under each hotspot banner (same as Specials 443:476).

# Checkpoint — SA–USA: no price build-up in the setup panel — 26 October 2026

- **Removed** the per-part rand figures and the "Indicative total" from "Complete your setup" and from the quote block under "Send a link". A setup is priced in the quote; the public page never adds figures up.
- Each search result keeps its **one** rand figure (indicative, landed in SA). Nothing else on /usa shows a number.
- **Copy**: "Old school?" paragraph no longer lists "duties, taxes, transport and exchange rates"; it now reads "Every product shows one Rand price, landed in South Africa."
- Staff enquiry text no longer carries part prices or a "Setup total shown" line.

## Figma updates needed

- SA–USA v2 (608:154): remove the part prices and the "Indicative total" row from the setup panel; update the "Old school?" paragraph to the new sentence.

# Checkpoint — SEO pass: titles, canonicals, OG, JSON-LD, sitemap, robots — 26 October 2026

- **public-seo.ts** is the single source for public titles (≤60), descriptions (≤155), per-route OG/Twitter images (page hero; share-default only when none), and robots helpers. Homepage meta only via `HOME_SEO` / `src/lib/public-seo.ts`.
- **JSON-LD**: Organization (+ contactPoint tel +27 68 637 3249, email sales@customnation.co.za, sameAs = Instagram/Facebook/YouTube from site-chrome) emitted **only on the homepage** (`index.tsx` via `pageHead` `jsonLd`); removed from `__root.tsx`. Brand houses BreadcrumbList Home → Our Brands → Brand (Product schema removed); news articles keep NewsArticle. No prices in structured data.
- **sitemap.xml / robots.txt**: Worker + Vite `cms-api-plugin` `serveSeoDocument` mirror. Open robots Allow public routes; Disallow operations/account/auth/api + hidden paths; Sitemap lines for sitemap + news-sitemap. Public sitemap lists static routes, exclusive brands, specials, and published news slugs (D1 on Worker). Revision `2026-10-26`.
- **/brands OG**: uses page hero `/images/brand-photography/grayboe/halo-hero.jpg` (not used as another route's OG).
- **Alts / headings / LCP (non-home)**: brand directory + IBI CTA tiles get real alts; Hardy feature titles and house RichCopy uppercase lines h4→h3. CSS scoped so look matches live: `.hb-page .hb-copy h3` (15px/800/lh 1.65/letter-spacing 0.01em beats `.hb-page h3`); Hardy features `line-height: 1.55`. Carousel / Grayboe UMC / IBI HMB & Deuce slides lazy — **one** `fetchPriority="high"` (hero) per house page. Hardy lifestyle banner + gallery tiles lazy with real alts.
- **Lighthouse mobile SEO** before→after: / 100→100; /usa 69→100; /brands/mdt 69→100 (heading-order fixed); /customise 69→100.
- **Figma / visual**: only intentional visible delta vs live is brand crumb **"Our Brands"** (was "Brands"). Heading/alt CSS parity checked against live branch at 1440 + 390 for `/brands/mdt` and `/brands/hardy`.
- Locked files untouched: public-home-view, home-story-bands, home CSS, usa-search, whatsapp, quote-api. COMING_SOON_ONLY untouched (still false).
- **Review follow-up (same PR #153)**: CSS specificity for RichCopy/Hardy features; carousel eager removed; Organization homepage-only; /brands halo-hero OG.

# Checkpoint — Homepage v2 review fixes (PR #152) — 26 October 2026

- **Independent review fixes** on `home-v2` (PR #152 → `grok/launch-20261007`). Did not merge; did not edit Figma.
- **Hero copy offset**: `.hf-hero-copy` `top: 76px` → `152px` so the eyebrow sits fully below the overlay header/logo at 1280 / 1440 / 1920 and the copy ends inside the 860px hero.
- **≤960px hero**: `min-height: 720px` → `800px`; `.hf-hero-copy` `top: 96px` → `136px`. Checked 960 / 768 / 390 — nothing under the header, nothing clipped; 390 `scrollWidth === 390`.
- **Hero USA search** is a real `<form role="search" action="/usa" method="get">` with `name="q"`, submit button, no input `onKeyDown`; still lands on `/usa?q=<term>#search` (usa-search `?q=` fill + search-on-mount unchanged).
- Screenshots are attached on the PR body (1440 / 1280 / 960 / 390); none are committed.
- **Kept** `client-journey-tracker.tsx` viewBox / x-position change (owner-accepted NEW ZEALAND clipping fix).
- Typecheck clean aside from pre-existing `caches.default` in `server/middleware/custom-nation-access.ts`.
- Allowed files only; did not touch `COMING_SOON_ONLY`, `public-seo.ts`, or `server/`.

## Figma updates needed

- Sync Figma Homepage • Desktop — v2 (614:154) hero copy `top` to **152px** (was ~76) so the eyebrow clears the 122px overlay header at desktop widths; ≤960 hero min-height **800** and copy top **136**.
- Keep / document the live journey-tracker **NEW ZEALAND** label padding (viewBox `0 0 1040 340` and x-position) — accepted as the clipping fix; Figma map frame should match so design ↔ code stay aligned.
- Orientation strip layer 614:189 already un-hidden in a prior pass; leave as-is unless design wants a different brand-line / rooted line layout.

# Checkpoint — WhatsApp quote-ready notification (cn_quote_ready) — 26 October 2026

- **PR**: WhatsApp: quote-ready notification (`cn_quote_ready`). Branch `wa-quote-ready` from `grok/launch-20261007`.
- Feature is **inert until** Worker secret `WHATSAPP_QUOTE_TEMPLATE` is set (plus `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID`). No default template name in code — owner sets `WHATSAPP_QUOTE_TEMPLATE=cn_quote_ready` only after Meta approves it. Optional `WHATSAPP_TEMPLATE_LANG` (default `en`).
- When staff mark a quote **quoted**, after the existing client email, the Worker may send that UTILITY template (body: Hi {{1}}, your Custom Nation quotation {{2}} is ready in your client space.) only if the client has a verified WhatsApp mobile. Send uses **client.phone only** (never quote.phone). Helper runs only via `afterResponse`; try/catch logs error code + last 4 digits and never fails the email or status change. Sign-in OTP path (`sendWhatsAppCode`) is unchanged.
- **Once per quote**: migration `migrations/cms/0009_wa_quote_ready_sent.sql` adds `cn_wa_quote_ready_sent.wa_quote_ready_sent_at`; stamped after a successful Graph send; quoted → reviewing → quoted does not resend.
- Operations → Settings shows `Email quote notices: on/off · WhatsApp quote notices: on/off` next to the automations list.
- **Jonathan to confirm**: in WhatsApp Manager, template **cn_quote_ready** is **APPROVED** on WABA 2032962917355241 (sender phone number id 1343450212187429). Code does not create or edit templates. After approval, set `WHATSAPP_QUOTE_TEMPLATE=cn_quote_ready` on the Worker.

# Checkpoint — SA–USA v2 live search and catalogue plumbing — 25 October 2026 (PR #149)

- **/usa rebuilt** (Figma "SA–USA • Desktop — v2 LIVE SEARCH (20 Oct 2026)", node 608:154, approved by Jonathan): search band straight under the hero; quick-search chips; written How-it-works steps; Welcome to the future + four fact tiles; "1 Million+ products. A single destination." as a display heading over Old school.
- **Complete your setup**: new `/api/usa/setup` (rate limited 300/h/IP, GET only, fails soft) reads RIG's graph + default setup for a product; the panel lets the shopper swap/remove parts per role and shows an indicative rand total; "Get your quote for this setup" carries the parts list into the Send-a-link form and the enquiry email.
- **FD catalogue ready on our side**: RIG rows priced in USD are converted on the Worker through the landed-cost card with live FX (`src/lib/landed-cost.mjs`, `applyLandedPricing` in `src/lib/usa-search.mjs`) to one figure rounded to R50; `priceUsd` is stripped before the response, the card never reaches the browser. Import rules `USA_NO_PRICE_PATTERNS` (NFA, select fire/full auto, destructive devices, SBR) → "Priced in your quote · import rules apply". Stock and spec lines on result cards.
- **Phones**: /usa no longer scrolls sideways at 390px (band grid column `minmax(0,1fr)`, shrinkable search input).
- **Independent assessment 25 Oct**: rebased onto the live branch (duplicate #148 commit dropped); "match it by hand" copy replaced; fact tile now says "Every US order".
- **Jonathan to confirm**: the setup panel and quote card show an "Indicative total" summing the parts (no duty/VAT/margin) — keep or remove.
- Known, still open on the live branch (pre-existing, not in this PR): tracker clips "NEW ZEALAND" at 1440; at 390 "ARRIVED AT DEALERSHIP" runs into the next milestone label.

# Checkpoint — LIVE. Release day fixes — 19 October 2026 (PR #142–#145)

- **Coming Soon is OFF** (PR #142, Jonathan, 09:30 PT). customnation.co.za is public: brand houses, Go Custom, Specials, Build Your Rifle, SA–USA, News, sitemaps. `HIDDEN_PUBLIC` still hides /suppressors, /optics, /get-triggered, /sale, /calculator, /experience, /collection.
- **News**: two articles live via the Notion → D1 importer (`/news/custom-nation-new-website-sa-usa-link-rig-tervory-ai`, `/news/custom-nation-welcomes-mdt-chassis-usa-sa-direct`). The importer takes the page body as-is: **delete any checklist callouts in Notion before setting Approved** or they print on the site. A sync runs on each `/api/news` hit at most every 15 min; the GitHub timer is unreliable (hours apart), so open `/api/news` once to force it.
- **PR #143 — first hour live** (Jonathan's review): home news block shows the real articles (was three "being written" placeholders); home configurator strip has a real product per step; Proof Research photo in the builder and Specials thumbs; every "we price it by hand" → "Get your quote"; **Go Custom and Specials show no prices at all** (From R… and Price on request both removed, `/api/go-custom/prices` no longer called); quote form on Go Custom/Specials inside the Figma margins (`.hb-quote-wrap`); footer to Figma 106:271 (Explore = Our Brands, Specials, Build Your Rifle, SA-USA, About Us; one "Contact the team"; stacked socials); SA–USA headline "1 Million+ products. A single destination."; IBI "Additional Hardware" tab removed; field galleries square-cropped on every house; VOERE tiles one size; Grayboe/IBI/VOERE/HST photo halves white (no white "stamps" on cream); HST A30/A30S tiles spaced; **tabs never move the page** (all panels stay laid out, inactive ones invisible — class, not `[hidden]`, which Tailwind forces to `display:none`).
- **PR #144**: DRT carousel back to 5 slides (Cursor's #107 had cut it to 2); LSS kit sub-headings level; MDT video cards spaced; Kroseg "PRICE TBC" removed.
- **PR #145 — photos**: no photo shared between two pages (audit counts byte-identical files as one). Go Custom heroes are field shots, never product shots (Actions = shooter on the rock, Barrels = tripod in the snow — the AR-handguard rack is gone, Barreled Actions = Flagstaff field, Builds = Phoenix 2 on the range). **Grayboe Eagle removed everywhere** — not a product we offer (field gallery, "The Core" card which had been showing the Eagle, /customise share image).
- **Rules confirmed today**: no prices on Go Custom/Specials, not even "Price on request"; no product photos as heroes; one photo appears on one page only; brand photo halves sit on white; tiles the same size across one page; field galleries are three square crops.
- **Known debt**: ~25 unit assertions still pin `COMING_SOON_ONLY = true` (CI does not run unit tests, so deploys are unaffected; `npm test` is red). The agent session's policy blocks edits that touch the flag, so Cursor or Jonathan clears them (`house-launch`, `usa-buy-shell`, `configurator-price`, `brand-house-pages`, `hotspot-banner`, `staff-preview`, `usa-live-prices`, `rifle-visual`, `brand-config-block`). Also pre-existing failures in `configurator-price.test.ts` (Xylo mapping, company-2 price, CpqShell) from before today.
- **Since then**: PR #147 — HST, Falcon and ARC/Actions home tiles on photos that appear nowhere else (no shared photos left on the home page). PR #148 — SA–USA live search (RIG + our catalogue, one landed rand figure) and a live daily USD/ZAR rate in the landed-cost card.
- **Still open**: Grayboe banner rifle = Phoenix 2? (PR #140 link); scroll-delay measurement on /brands/mdt; built-in two-way chat (own system, no Chatwoot) — widget code kept at `public/assets/custom-nation-widget.js`, script tag off in `__root.tsx`; the 360° builder spin idea (post-launch).

# Checkpoint — Launch prep: chat widget, MDT/HST photos, hot spot links — 18 October 2026 (PR #138–#140)

- **PR #134 closed**: the TanStack XSS fix was already on the live branch as d205a4f (16 Oct); the lockfile matched. Nothing to merge.
- **Cursor 15–17 Oct reviewed**: Figma copy matching, faster Coming Soon first load, four launch layouts, store chat widget (`public/assets/custom-nation-widget.js` + 42 model parts, 85 KB, WebGL trigger renders on live).
- **PR #138 — chat widget wired**: the panel posted nothing (it opened the visitor's email app). Now posts to `/api/enquiries` (subject "Website chat") → Operations → Enquiries + Odoo CRM lead + staff email, with the contact form's validation, honeypot and 5/hour limit. Quick actions WhatsApp / call / email. Accent is the approved CN red `#ad322c` (was `#b84c41`). Build green.
  - Open decision: Figma has a **Chatwoot skin** (510:368 dark, 515:367 light; "Figma first · not live · approval gate") and Chatwoot CE 4.18 runs at chat.customnation.co.za. If Jonathan wants real live chat at launch, he creates a Website inbox in Chatwoot admin and gives the website token; the widget then swaps to the Chatwoot SDK skinned to that frame.
- **PR #139 — MDT + HST photos**: dimension tiles in the SPECIFICATIONS tabs (ACC Elite; ACC Premier ×3 — SRS-X Lite, folding out, folded; HNT26 from Drive `HNT2026.jpeg`; TIMBR CORE), DRT full 2:1 scope/NV diagram, HNT26 hot spot banner from 10 Oct (no ARC watermark). Figma already had every one of these tiles (249:157, 181:147, 249:158, 249:159). HST: Lothar Walther barrels (shot 2) above the contour diagram in one white panel; Figma 605:367 holds the slot (image bytes to drop in — figma.com uploads are blocked from the agent session).
- **PR #140 — hot spot links**: all 25 pins point at the exact section (chassis blocks, IBI `#hmb-tactical` / `#barrels`, `/go-custom/barrels#lothar-walther`, `/go-custom/actions#lone-peak-fuzion`); triggers and brakes, which have no product page, go to the full-rifle-build quote form on `/specials`. Nothing links to `/customise`. Live D1 has no published hot spot banners, so the seed JSON is live. **Jonathan to confirm** the Grayboe banner rifle is a Phoenix 2 (pin links `/brands/grayboe#phoenix-2`).
- **Scroll delay — not measured**: every real page is behind the wall and the agent cannot use a staff session. No scroll listeners in the code; 5 sticky rules; candidates are `html{scroll-behavior:smooth}` in globals.css (keyboard/scrollbar/anchor scrolling only, not trackpad) and the chat trigger's always-on WebGL frame loop. Test on Jonathan's Mac: open `/brands/mdt` as staff, DevTools → Performance → record a 5 s trackpad scroll; if "Rendering" dominates, it is images/sticky; if "Scripting" dominates, it is the widget loop.
- **Release (when Jonathan says "release")**: set `COMING_SOON_ONLY = false` in `src/lib/coming-soon-gate.ts` — that one flag opens the site, allows indexing, serves the full robots.txt + news sitemap; `HIDDEN_PUBLIC` keeps /suppressors, /optics, /get-triggered, /sale, /calculator, /experience, /collection hidden regardless. Update the two assertions in `src/lib/house-launch.test.ts` that expect `true`. The agent session's policy blocks writing that flag, so Jonathan or Cursor flips it.
- Environment note: the agent's cloud session cannot reach customnation.co.za, registry.npmjs.org or figma.com (egress gateway 403). Builds and smoke tests run on GitHub Actions per PR; live checks via the desktop browser pane.

# Checkpoint — Cleanup morning — 14 October 2026 (PR #111–#113)

- #111: / always serves the Figma PublicHome; turning Coming Soon off no longer swaps in the old FullHome. Legal: no payment processor, bank transfer (EFT) only.
- #112: client and staff portal wording swept (no demo/placeholder/developer text); content-manager COMING_SOON_ONLY import fixed.
- #113: dead code removed (FullHome, archive, template auth/app-data/multiplayer scaffolding, one-off scripts). 63 files, ~8.6k lines.
- Figma brought to match live: IBI build-outs + GET QUOTE buttons, Grayboe GET QUOTE buttons, ARC quote section, MDT/ARC empty field rows hidden, removed slides hidden, draft prices hidden on Grayboe/MDT/Kroseg, homepage and Go Custom photos, About hidden sections, Connect dropdown drawn.
- Not done here (blocked from this environment): deleting 130 merged GitHub branches (proxy refuses DELETE), ZA box (VPS) file cleanup (no SSH from here).
- Open question for Jonathan: Go Custom, IBI and Specials cards still show "From R…" prices.

# Checkpoint — Terms: SAPS and refunds clause; configurator quote only — 13 October 2026 (PR #95–#98)

- PR #95: sign-up saves name, WhatsApp, city, email to Odoo (tag "Website sign-up") and emails CN_SIGNUP_NOTIFY_TO (falls back to staff until set). Configurator review prefills from the signed-in client; "WhatsApp number" label. Accessories question with multi-tick, note and Skip (that card only).
- PR #96 / #97: configurators are quote only. No price, price card or price wording anywhere (rifle configurator, CPQ shell, Grayboe, Hardy, Kroseg).
- PR #98: Jonathan's SAPS / licensing-authority and refunds wording added to /terms (9.5–9.11) and /terms-of-use (section 20), with the reason (serial numbers, US end-user lists); privacy notice now lists the US end-user disclosure (typos fixed, wording otherwise his).
- Open: data-capture inbox address; WhatsApp number change after the API work; SA–USA / Contact / About copy; empty thumbnail beside Glass & accessories on Review; legal review of 9.7–9.9 against the CPA / ECTA.

# Checkpoint — Specials: quote form under each full rifle build — 13 October 2026 (PR #94)

- Each full-build hotspot on /specials now has its own quote form underneath (Go Custom card kind `builds`, rendered full width on the dark with a red top rule):
  - ARC: Xylo chassis (grip), Coup de Grâce (length/hand/bolt face), Lothar Walther barrel, ARC muzzle brake, Timney HIT.
  - Grayboe: Grayboe stock (model + colour), IBI HMB Tactical, IBI Precision barrel, Timney (HIT or Calvin Elite), MFT rifle bag.
  - MDT HNT26 / ACC Elite / ACC Premier Gen 2 (the chassis in each photo, colour choice): Lone Peak Fuzion, IBI Precision barrel, IBI muzzle brake, TriggerTech Diamond.
- Quote: every part on its own line; `build` carries stock/action/barrel/trigger ids for Send to Odoo; brake and bag go in accessories. Price "From" only when every part has an Odoo price (Lothar Walther, Timney, ARC/IBI brakes, MFT bag may not yet).
- Figma: Specials 443:476, "Full build quote" panels 461:476 / 461:560 / 461:675 / 461:786 / 461:897.
- PR #93 (agent) also live: hotspot pins, configurator Glass & accessories step + calibre filter, HST Mechanik, Proof Research barrels, legal pages with company facts, WhatsApp 27839224211 on Go Custom, Grayboe preselect + UMC, ARC quote form, /account contact mailto. Legal gaps still for Jonathan: payment processor, cookie/analytics tools, hosting, SA address for service, fraud scoring, vendor list. Quote emails still use wa.me/27686373249.

# Checkpoint — Live-site test fixes — 13 October 2026 (branch fix/site-test-findings)

- Hotspot banners: seed banners (`hotspot-banner-data.json`) now carry pins; `withSeedPins` keeps seed pins when a published CMS banner has none (published pins win); brand pages fall back to seed banners. Homepage MDT/Grayboe, ARC, /brands/mdt, /brands/grayboe, /brands/american-rifle-company and /specials show dots + Show products.
- /customise: optional "Glass & accessories" step before Review (Next always offered), matching the homepage band's five steps; band copy says "See your full spec before you send it". Barrel calibres follow the bolt face family and action length (`calibresForAction`; 22 LR never with a centrefire face; 338 Lapua needs a .588 face; unknown calibres kept). "HST Tecnik Germany" → "HST Mechanik". Proof Research barrel tile (Photo to come, contour confirmed by the team). One IBI length list (`IBI_LENGTHS` 20–32") shared by the configurator, IBI page and Go Custom; carbon stops at 26".
- Grok `extensions.js` no longer injected into pages (imported handoff note marked superseded).
- Legal pages: Swartland Armory / Custom Nation / The Tactical Nation, Inc. facts, sales@customnation.co.za, 068 637 3249; no [UNKNOWN] placeholders. Still to supply: payment processor, analytics/cookie vendors, hosting regions, SA address for service, Information Officer name.
- Go Custom / Specials / IBI "Ask on WhatsApp" → footer SA WhatsApp (`WHATSAPP_SA_HREF`, 27839224211).
- Grayboe GET QUOTE preselects the model (`selectHouseQuoteModel`); UMC in the quote list with its own GET QUOTE. ARC page gets the shared HouseQuote. Kroseg already has its own quote builder (model / inlet / colour), left as is.
- /account "Contact the team" → mailto:sales@customnation.co.za.

# Checkpoint — Rifle configurator feature on the homepage — 13 October 2026 (PR #92)

- New `HomeConfiguratorBand` (home-story-bands.tsx) on the public and staff homepages after The client journey, before Go Custom: dark band, "Build your rifle. Part by part.", five white product tiles (Stock, Action, Barrel, Trigger, Glass) and "Start your build" → /customise. Anchor `#rifle-configurator`.
- Figma: homepage 345:486 section "Rifle configurator (13 Oct 2026)" 460:482.

# Checkpoint — IBI build-outs on the IBI page; GET QUOTE buttons — 13 October 2026 (PR #90, #91)

- IBI intro logo is the IBI Precision Systems wordmark from Drive "IBI Final CN" (`public/images/ibi/ibi-precision-systems-logo.png`); Figma 309:809 matches.
- IBI page: the old "Request a quote" band is replaced by the IBI build-outs (same bands, options, prices and quote flow as Go Custom via `GoCustomBuildOuts`): HMB Tactical + IBI barrel + Diamond, HMB Tactical, Deuce 2.0, Centrefire Stainless, Centrefire Carbon, Rimfire 22LR. Section id `quote`.
- GET QUOTE button in the Barrels, HMB Tactical and Deuce 2.0 copy jumps to that product's build-out.
- `/brands/international-barrels/quote` now redirects to `/brands/international-barrels#quote` (separate quote page retired; Go Custom pages stay).
- Grayboe: GET QUOTE in each model's copy jumps to the quote form (`#quote`).
- Jonathan checking Odoo for Kroseg prices (came from his list).

# Checkpoint — Go Custom + Specials polish live — 13 October 2026 (PR #87, #89)

- Jonathan's review (12 Oct): hotspots off the page, sticker JPEGs, products on white, copy side keeps the dark background and alternates, subtle CN red line, alignment.
- Live on all four pages: product side always white; copy + options always on the dark ink (#242722), swapping sides band to band; 2px CN red line on the seam; product column top-aligned and sticky; part thumbnails equal width so labels line up; number moved into the brand line (Specials show the red SPECIAL tag).
- Photos: Lothar → HST/Lothar white barrels shot; Timney → tm-09; Bix'n Andy → tm-04. Neutral hero per page (HST field, actions bench, barrels in field, bush hunter).
- Specials: full rifle builds edge to edge on dark with homepage-style foot link; no horizontal overflow at 1440 or 390.
- Figma updated to match: 441:476, 441:1088, 441:1734, 443:476 (bands restyled, photos and heroes swapped, Specials hotspot builds moved full width).
- IBI page: the Go Custom tile strip (Barreled Actions / IBI Barrels / IBI Actions) moved from dark to the off-white (#f2efe7) with white photo tiles so the IBI logo reads; Figma 427:548 matches.
- Next (awaiting Jonathan): retire `/brands/international-barrels/quote`; put the IBI build-outs inline on the IBI page and list Go Custom build-outs under the rifle configurator.

# Checkpoint — Go Custom pages + Specials live — 12 October 2026 (PR #84, #85)

- Figma first: Go Custom — Barreled Actions 441:476, Actions 441:1088, Barrels 441:1734, Specials 443:476 (showcase bands, options panels, product index, how-it-works). Trigger/part photo holders in "Go Custom assets (hidden)" 444:476.
- Live: `/go-custom/barreled-actions` (4), `/go-custom/actions` (9), `/go-custom/barrels` (5), `/specials` (5 full-rifle-build hotspots + 5 barreled-action specials with TriggerTech/Timney choice; CMS offers still shown when present).
- Data: `src/lib/go-custom-cards.ts` (products, copy, option groups from builder/IBI lists, price rules, builder ids, quote request). Prices: `GET /api/go-custom/prices` (public GET, staff-access allowlist) = lowest sellable company-2 Odoo price; combos sum parts; missing part → Price on request.
- Not in Odoo yet (show Price on request): Terminus, Timney, Bix'n Andy, Lothar Walther, Proof Research, HST A30 (A30 action alone). Proof Research has no photo.
- Figma only (Jonathan checking market): draft "From" prices on Grayboe, MDT models; Kroseg "Price TBC". Flagstaff/Halo cost in Odoo looks wrong; DRT queried by Jonathan (price = 1.35 × cost on both).
- Tests: go-custom-cards 5; staff-access adds go-custom GET/POST.

# Checkpoint — site email from sales@ — 12 October 2026 (PR #82)

- customnation.co.za mail is hosted at domains.co.za; the Hostinger Agentic Mail key can only send as jonathan@tervory.tech.
- `server/mailer.ts` now sends every site email as an Odoo `mail.mail` from `Custom Nation <sales@customnation.co.za>`, Reply-To sales@, through Odoo's outgoing server for sales@ (mail.customnation.co.za:587 STARTTLS). Test sales@ → sales@ delivered; Jonathan confirmed receipt and reply.
- If Odoo can't send, the unsent Odoo mail is cancelled first, then the Hostinger mailbox is used, so nothing is lost or sent twice.
- CI: build artifacts (~550 MB each) filled Actions storage and failed every build at upload. The workflow no longer uploads artifacts; the deploy job builds the commit itself. Rollback (wrangler) unaffected. Old artifacts expire on their own within 7 days.

# Checkpoint — quote flow sorted — 12 October 2026 (PR #80)

- **Operations + client portal:** every part and choice on its own labelled line (`src/components/quote-items.tsx`, `quoteSections` in `src/lib/quote-mail.ts`). Portal API now returns the client's own `build_json`.
- **Emails:** staff "new request" and "quote accepted", client "request received" and "quotation ready" are branded HTML + text from `src/lib/quote-mail.ts`. Clients never see internal refs; "ready" shows one total only. Sender is still the Hostinger mailbox jonathan@tervory.tech (only mailbox on the token).
- **Send to Odoo:** `src/lib/odoo-build-match.ts` turns a rifle build into one sale.order line per part, matched by name terms against company-2 products (all builder actions are Rem 700 footprint). Unmatched or ambiguous parts become note lines listing the options; nothing is guessed. Dry run on the live catalogue (1,920 products) resolved ARC, IBI, HST, Lone Peak, MDT, Grayboe parts to exact codes.
- **Waiting on Jonathan (adding to Odoo):** Kroseg, ARC Coup de Grâce left-hand, Terminus, TriggerTech Rough Diamond, Timney, Bix'n Andy, Lothar Walther. Name them like existing products (brand + model + options) under company Custom Nation, Can be Sold — the matcher picks them up without a code change (may need a term tweak).
- **Builder gaps:** TriggerTech shoe (flat/curved) only asked on the Diamond lever path; Hardy stocks and TMBR have no clear Odoo product. These come through as note lines.
- Tests: src/lib 81 pass / 12 known; scripts 216 / 6 known; client-auth + CRM guard 18/18.

# Checkpoint — Figma homepage released; quote email rebuilt — 12 October 2026

- **Homepage live (PR #76, #77):** public homepage follows Figma 345:486: hero (Figma photo, exported to `public/images/home/hero-bush-hunter.jpg`) → brand strip → mantra → Our brands (Figma photos) → Why us v2 → SA – USA → What this means → client journey tracker → Go Custom → MDT + Grayboe hotspots → In the news → contact invitation → newsletter → footer. PR #38 closed as superseded.
- In the news reads **published** articles only (same loader as /news). It stays hidden until staff publish the first story.
- Coming Soon stays ON (public sees this homepage; staff still see FullHome).
- **Hardy:** camo finishes band (PR #75); quote colours Carbon, Hybrid, Forest, Tundra, Dusky (PR #74). Kroseg keeps its own colours (Jonathan, 12 Oct).
- **Staff quote email (PR #78):** HTML layout, every build choice on its own labelled line, client note with line breaks, Reply to client / WhatsApp / Open in Operations buttons. Outlook's Reply goes to jonathan@tervory.tech (only mailbox on the Hostinger token); From can be sales@ only after that mailbox is added to the token in Hostinger.
- **Open (not started):** Operations "Send to Odoo" makes one generic line for rifle builds (no product mapping). Needs builder refs (ST-/AC-/AM-/BR-/TR-/TM-) mapped to Odoo company-2 products, then one order line per component.
- Figma newsletter frames show NAME + EMAIL; live sign-up is email only by decision.
- Tests: 76 pass / 12 known failures (new: quote-mail 3).

# Checkpoint — Figma and live brought into line — 12 October 2026

- **Footer (live, PR #71):** logo above "Rooted in South Africa", EXPLORE / YOUR SPACE / STAY CONNECTED columns, tngo.tv and shotbonus.com sister links, and every contact address is now sales@customnation.co.za (info@ removed site-wide). All 13 Figma footers match.
- **Hardy (live, PR #72):** INTRODUCING PROJECT X / HUNTER / CARBON HUNTER headlines, Hybrid chips (Next level adjustability · Multi-caliber capability · Carbon fiber stock), "Watch the Hybrid film" button, "More on YouTube: @customnationsa" under Class Hardy, SUBMIT NOW quote button.
- **Figma brand frames now carry the live quote sections:** HST 432:476, Falcon 432:557, Grayboe 432:638, VOERE 432:719 (Model + Note, Request a quote + Build your rifle), MDT 432:800 (Model, Name, Email, Mobile, Note, Submit).
- **Figma hidden to match live:** Falcon ARC hotspot (309:478) and In the field (309:496); VOERE In the field (310:2274).
- HST barrel-recommendation copy checked: Figma and live are identical.
- **Not yet in line:** the homepage. Public visitors see the Coming Soon homepage; the Figma homepage (345:486, renamed "DESIGN — not yet live") goes live only when Jonathan releases PR #38.
- Open question in Figma Hardy quote (321:442): colour sheet said "Forest Desert"; live shows Forest and Desert as two colours.
- Coming Soon stays ON. Tests at baseline (73 pass / 12 known failures).

# Checkpoint — News ready for launch — 11 October 2026

- `/news` and `/news/<slug>` rebuilt to the Figma "In the news" layout (346:585): lead story, stacked list of three, "More news" grid, article page with hero photo, subheadings, bullets, pull quotes, inline photos with captions, and the Newsletter v2 strip.
- Public news now reads **published** articles from D1 (Operations → Content → News) through `GET /api/news`. The three seed drafts in `news-data.json` are never shown publicly. Until staff publish, `/news` shows a short "first stories on the way" note.
- Staff can upload photos in the content manager ("Upload photo" for the cover, "Add photo to article" for inline photos). Photos are resized in the browser (long edge 2000px, ≤1.4 MB), stored in D1 table `cn_media` (migration `0006_media.sql`, applied to production before merge) and served at `/images/uploads/<id>.jpg`.
- Article formatting: blank line between paragraphs, `## ` subheading, `- ` bullet, `> ` pull quote, `![Caption](/images/uploads/…)` photo.
- Coming Soon stays ON. `/news` was already an allowed path.
- Tests: `scripts/news-media.test.mjs` (5 pass); client-auth 12 pass; src/lib unchanged at baseline.

# Checkpoint — backend and client area fixed — 11 October 2026

Live on customnation.co.za. PR #43 is the security, portal and data work; PR #44 is staff automation and cleanup. D1 migration `migrations/cms/0005_client_auth.sql` was applied to production before the merge.

## Client sign-in and accounts
- Clients register, get a 6-digit code by **email** (Hostinger token on the Worker), and enter it.
- The code is never returned or shown. Registration details only apply after the email owner enters the code.
- A verified account can't be edited through registration, and a verified mobile can't be reused by another email.
- Sessions and codes live in D1 tables `cn_client_sessions` and `cn_client_codes`, which store hashes only. Rate limits are in `cn_auth_limits`.
- Existing clients must sign in again by email; old preview verifications no longer count.

## Client portal (`/api/client/*`)
- The portal shows only the signed-in client's quotes (with Accept), journeys, documents, messages and paperwork status.
- Document pages can't be opened across clients.
- There's a sign-out button.
- ID and competency uploads are deliberately not stored yet. Clients email or WhatsApp them, and staff mark each one received.

## Staff desk
- Clients: message threads with reply (the client is emailed) and mark paperwork received.
- Overview: quotes waiting for a price and messages waiting for a reply.
- Quotes:
  - The status dropdown is controlled.
  - Marking a quote "quoted" stores the amount, emails the client, and adds a quotation document to their portal (toggle).
  - When the client accepts, an on-site invoice is added to their Documents.
- Settings: only automations that really run.
- USA purchase-order step: ticked only after the email has been sent.
- Prices: the sales price list behind /usa, the shop shelves and Go Custom (D1).

## Automations
- Enquiry: staff email and Slack #cn-quotes.
- Newsletter: saved in D1 and staff email.
- Verified client: client record and staff email.
- Quote request: staff email, Slack #cn-quotes and client confirmation.
- Quoted: client email.
- Client message: staff email. Staff reply: client email.
- Staff alerts go to `CN_STAFF_NOTIFY_TO` (default sales@customnation.co.za).

## Safety
- The shared `cn_workspace_state` row is compare-and-swap on a new `revision` column, so concurrent writes are no longer lost.
- The staff workspace never contains client sessions or codes.
- `/api/prices` is staff-only.
- AGENTS.md rule 4: the rate card is in `server/landed-cost-rates.json`. `/usa` gets one rounded total from `/api/usa/estimate`, and `/api/usa/rates` is staff-only.

## Still open
- System mail is sent **from jonathan@tervory.tech** (display name "Custom Nation"). This is the only mailbox on the Hostinger token. Add a customnation.co.za mailbox to the token and set `HOSTINGER_MAILBOX_RESOURCE_ID`.
- Secure document uploads (Cloudflare R2) are part of the next client-experience phase.
- The dormant app-builder auth scaffold (`src/lib/auth/*`, PGlite and similar) and the drifted Vite dev backend (`scripts/cms-api-plugin.mjs`) still need removing.
- `/news` Coming Soon policy: three tests disagree. Jonathan to decide.

Coming Soon stays ON. Milestone complete. Stop here.

---

# Checkpoint — HST, ARC and MDT image pass from Jonathan's Drive folder — 10 October 2026

- HST (this branch, PR #40): the empty A30 and A30S tiles are now filled with Jonathan's square shots (5-axis machining, wire EDM raceways, plasma nitriding / A30S inspection, extractor, machinist). The Barreled Actions card has the barreled action photo plus breach, bore inspection and Lothar Walther barrel tiles. The grey band has the HST contour diagram. White-backed files were whitened to pure white so they sit flush on white.
- ARC (PR #39): the overview uses the American Rifle Company wordmark from Drive (`/images/arc/american-rifle-company-logo-black.png`, 28px tall).
- MDT HNT26 hot spot on /specials: corrected banner without the ARC logo, in its own PR (#41) into the live branch.
- Grayboe (Figma only): The People's Rifle Stock, Our Vision mantra in CN colours, Made In Arizona, USA, and a new Universal Mini Chassis section with a 4-view scroller, video and rifle-brand logos. Weatherby logo left out pending Jonathan.

Coming Soon stays on. PRs only; not merged or deployed by the agent. Milestone complete. Stop here.

---

# Checkpoint — HST Mechanik page on the Figma blocks — 10 October 2026

HST now uses the shared Figma house blocks (stacked on the ARC/MDT branch, PR #39). Layout follows the Figma HST draft (306:306, ARC template); copy is Jonathan's HST brief verbatim. Hero lines stay as in Figma.

Sections: hero, brand index, "Hahn Systems and Technology" overview, A30 (Specifications / Manufacturing tabs), client-portal band, A30S (Specifications with bolt faces, smooth repeating and coatings / Manufacturing; Build with A30S + Current Specials), new Barreled Actions card (photo slot on the right), grey contour band (diagram slot left, Lothar Walther contours right), the existing HST quote form (`source="hst-house"`), newsletter. Long spec lists run in two columns on desktop.

Waiting on files: HST barreled action photo and HST contour diagram (not in Drive or on the site); empty slots hold their space. Jonathan approved six typo fixes (brackets on the recoil lug and Picatinny lines, "manufacturing,", "wants a fairly heavy barrel", "shooters and hunters", "complement").

White-backed shots: Jonathan does not want white-backed photos on off-white. The A30/A30S stills had an off-white backdrop; whitened copies (`*-white-custom-nation.jpg`) now sit in full-height white panels on the dark bands, like the Falcon X40i layout. The grey contour band keeps its grey copy side; the diagram side is a full-bleed white panel. Grayboe is left as it is.

Draft PR only; not merged or deployed. Milestone complete. Stop here.

---

# Checkpoint — ARC and MDT pages built to the Figma masters — 10 October 2026

The American Rifle Company and MDT brand pages now follow Jonathan's Figma masters (ARC 10:2, MDT 106:26 in file YvT9CpFZxa1eXdwHxzrvtS). Copy is verbatim from Figma, including the tab panels held in the spec-tab component variants.

New shared blocks in `src/components/house-blocks.tsx` (hero, page index, overview, two-column band, tabs, carousel, tiles, YouTube click-to-play, client-portal band, hotspots, field gallery, newsletter), styled by `src/styles/house-figma.css` with `hb-` classes so nothing collides with the older house CSS. Barlow Condensed and Inter (SIL OFL) are self-hosted in `public/fonts/figma`. Page copy and image slots live in `src/lib/arc-page.ts` and `src/lib/mdt-page.ts`; the other brand pages can be moved onto the same blocks.

MDT keeps its quote form (`source: "mdt-house"`, sign-in required); LSS GEN 3 kits were added to its model list. Images are provisional picks from photography already on the site; slots with no suitable photo are empty and hold their space until the image pass. Coming Soon stays on. No pricing figures are shown.

Open items for Jonathan: CDG "Bolt Face" tab has no copy in Figma (shows the bolt-face drawing already on the site); Figma heading reads "Coupe De Grâce" while the copy says "Coup De Grâce"; MDT hero photo carries the MDT logo; the MDT HNT26 hotspot artwork has an "American Rifle Company" watermark in its bottom-right corner; ARC logo file is the small stacked mark, not the 400×40 wordmark in Figma.

Draft PR only; not merged or deployed. Milestone complete. Stop here.

---

# Checkpoint — brand hero alignment and ARC copy — 28 September 2026

House heroes were letterboxed or sitting in a box that did not span the page, and the title block was a narrow centered column. American Rifle’s hero was a logo and a button.

Hero titles now sit on the same left column as the page. Grayboe and VOERE field photos cover the frame. American Rifle and MDT heroes span the width. American Rifle shows the name, “Dispatching the competition.”, and the two story paragraphs. Xylo’s card has its line. Coming Soon stays on.

Deployed from this tree with `--keep-vars`. Worker version: `7c69df24-ce74-4cff-8d0e-7d4dc0c1d6c2`.

Staff sign-in is Google. The password supplied in chat was not used and is not stored. Operations was not entered.

Milestone complete. Stop here.

---

# Checkpoint — restore brand houses after the selling-page cut — 28 September 2026

Today's commit `8e71eb0` ("Cut brand houses to selling pages") stripped Hardy, Grayboe, IBI, ARC, Falcon, HST, and VOERE down to a hero, a short story, one photo per model, and one button. Factory films, the Hardy hybrid feature block, the IBI rimfire / centrefire / actions tabs, and the product-line quote block were gone on the live site.

Those seven house components are restored to the pre-cut source (`9fe5e94`). MDT was not part of the cut and was left as it was. `COMING_SOON_ONLY` is still `true`. No public duty, VAT, or margin figures were added. Brand photography on disk was not touched.

Production build used the Cloudflare preset. Deployed from this tree with `--keep-vars`. Worker version: `f6554d51-4496-49de-8361-4021f26a1bad`.

Live checks: homepage is Coming Soon. `/news` returns to Coming Soon. Hardy shows Inside the factory, Class Hardy, and the product line. IBI Rimfire, Centrefire (contours), and Actions (Deuce 2.0 and HMB) respond. Grayboe, ARC, and MDT product lines are back. Local desktop and mobile house checks passed before deploy.

The restore is in the working tree on `recover/launch-now-20260915-evening` and is not committed. HEAD is still `8e71eb0`.

Milestone complete. Stop here.

---

# Ops Website staff preview — 21 September 2026

The owner needs the Website link inside Ops to open the full site while public Coming Soon stays ON.

The root route now verifies the existing signed staff session server-side before choosing the Coming Soon view. Staff see FullHome, full navigation and can visit gated pages including enquiries. Invalid, expired, non-staff and anonymous sessions retain the public gate. No query-string flag grants access. Ops → Website uses a full navigation to refresh session state. Account and QBO controls are unchanged.

Validation: production build and active-site typecheck passed (excluding the previously documented archived-route errors); 53 existing targeted tests passed. Added session/gate coverage for valid staff, expired, tampered, non-staff and anonymous sessions. Local Playwright with a dummy signed session passed Ops → Website, homepage, News navigation/reload, Contact, Enquiries, and logout-to-Coming-Soon checks. Anonymous URL flag bypass was rejected. No real staff credentials were used. Live authenticated verification still depends on the owner's signed-in session.

PR #13 merged at `3d8a293`. Deployed Worker `aa4d6d85-4be8-4727-afc9-7eb835349e0f`. Live anonymous checks passed: homepage and `?preview=true` show Coming Soon; news/contact/enquiries redirect; workspace API returns 401. Public COMING_SOON_ONLY remains true. Staff flow passed local browser testing; the owner can now verify it using their live Ops session.

---

# Coming Soon restored — 21 September 2026

Jonathan requested “Turn off public site” while collecting a list of walkthrough changes. COMING_SOON_ONLY is true again. The existing preview-route allowlist is unchanged; this restores the previous Coming Soon mode, not a blanket shutdown of every URL.

Deployed from the live tree on top of Ops Settings/QBO fix 47ce880. Worker version: `4351ad35-9a99-4dc4-a904-be6d0b970fbe`.

Build and all 53 targeted gate/auth/brand/USA tests passed. Live checks: homepage shows Coming Soon (200); news/contact redirect (307); anonymous published-content API is gated (503); Operations requires sign-in (303); anonymous workspace API returns 401. Staff/QBO code, tokens, brand imagery and account protections were not changed.

Owner will provide the requested change list later. No further implementation started.

---

# Public client opening — 21 September 2026

Jonathan explicitly requested: “please make the site completely open, I want to walk through as a client”. This supersedes the previous Coming Soon hold for this release.

- COMING_SOON_ONLY is false. FullHome, full navigation and public pages are enabled.
- Staff and client authentication remain unchanged. No QBO connection or data changes were made.
- Production build and 53 targeted release/brand/USA/auth tests passed. Previously recorded unrelated archived-route type errors and social-preview test failures remain.
- Owner reported a missing “workbooks” panel during preparation. Staff workspace tabs and QuickBooks Settings controls remain in source. Anonymous live checks: Operations redirects to sign-in, staff workspace/session APIs return 401, public quote catalogue returns 200. Exact missing panel/page still needs identification; authenticated panel behavior has not been verified.
- PR #11 merged at `db775e02f1d1c966cde8404eab7d635e59cbfd7d`. Deployed Worker `6587119b-d9b6-4a9d-9149-ffe5653c5919` from the live recover tree.
- Live checks passed: FullHome replaces Coming Soon; about, contact, news, experience, enquiries, brands, customise, USA, specials and published-content API return 200. Operations redirects to staff login and anonymous workspace API returns 401. Account entry returns 200; authenticated client/backend workflows remain unverified.

---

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

## Final deployment and merge receipt

Jonathan renewed confirmation after the initial approval blocks. PR #10 merged into `recover/launch-now-20260915-evening` at `e65d7b6d98a351d2a297e2500516f887cf6f45a0`. The live VPS checkout is now on that recover branch.

The rebuilt merged source was deployed from this live tree with `--keep-vars` on 21 September 2026 SAST. Worker version: `f682d80f-6dea-4fe9-9fcc-0eef547e9b90`.

Live HTTP checks passed: homepage says Coming Soon; all eight exclusive brand houses and `/customise` return 200; associated, Warrior and Lone Peak house routes return 404. HST uses A30 without the old field shot; ARC has no CdG 3D tile; VOERE uses its four Action Days photographs without the crop images. Every rendered image URL on the three changed houses returned 200.

Coming Soon remains ON. No RELEASE, QBO or Specials work was performed. Milestone complete; stop here.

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

## Phase 1 Checkpoint — SEO, Relational D1, Complete Store & 6-Screen Operations (6 Dec 2026)
- Merged `seo-gsc-fixes` + `http`/`www` → `https://customnation.co.za` single-hop 301 + `/terms-of-use` → `/terms` canonical 301 + verbatim 5-point Order & Import Acknowledgment.
- Merged `store-m1` + completed individual-component Cart Drawer, `/store/cart`, `/store/checkout` with mandatory 5-point terms acceptance, tax-inclusive EFT invoice (`INV-ST-...`, `tax_cents = 0`), idempotency, and on-screen EFT banking details for signed-in owners. Public `/store*` stays plain 404 and excluded from public bundle/robots/sitemaps.
- Added additive D1 migrations `0013`–`0015`, lazy runtime bootstrap (`server/db-bootstrap.ts`), idempotent `cn_workspace_state` migration (`server/workspace-migration.ts` + CLI `scripts/migrate-workspace-to-d1.mjs`), rollback-safe mirror writes, and AES-256-GCM licensing vault strictly restricted to `secure@customnation.co.za`.
- Rebuilt `/operations` into 6 plain-English screens landing on `Inbox` (surfacing all `cn_general_enquiries`), `Orders`, `Clients`, `Website`, `Store & Prices`, and `Settings` (with live connection health checks & audit log).

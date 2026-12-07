# Custom Nation — CMS Rebuild, Usable Operations, Store Completion & Site Upgrades Design

**Date:** 2026-12-06  
**Owner:** Jonathan (Custom Nation / Swartland Armory / The Tactical Nation, Inc.)  
**Repository:** `TNGO-TV/custom-nation-preview`  
**Base live branch:** `grok/launch-20261007` (merging `seo-gsc-fixes` and `store-m1`)  
**Working branch:** `codex/cms-operations-store-rebuild`  
**Deployment target:** Existing Cloudflare Worker `custom-nation` (account `d7000a5708fdeb67be6e21ee40e9105e`), D1 database `custom-nation-d1`, Nitro Cloudflare preset (`.output/server/wrangler.json`).

---

## 1. Intent & Why

Custom Nation's public site (`customnation.co.za`) is already ranking well in Google Search Console (351 clicks, 3,310 impressions, average position 11.5 across 25 indexed URLs) and its client email/WhatsApp sign-in and quoting workflows are live. However:

1. **The existing CMS is broken and unusable.** `server/public-content.ts` discards all D1 edits except news articles and hotspot banners, leaving the homepage, all 9 brand pages, Go Custom cards, specials, and `/usa` hardcoded in source files.
2. **The `/operations` back office is fragmented and error-prone.** It has 10 tabs with slogan titles, a dead `/operations/enquiries` link hiding 3 real enquiries in `cn_general_enquiries`, raw server errors leaking internals, pricing split across 3 screens (including a 1,844px Configurator screen), and all operational records jammed into one JSON blob (`cn_workspace_state`, stored as plain JSON via `server/workspace-row.ts`) while empty duplicate relational tables sit unused.
3. **The Store (`store-m1`) is half-built.** It has the 8 component shelves, Featured-per-shelf, hidden 404 gate, and basic product CRUD, but lacks the cart, checkout/terms acknowledgment, EFT invoice generation, and order lifecycle — and Jonathan wants the Store built first around **individual components**.
4. **The public site, SA–USA (RIG), and media experience can be significantly sharper** — adding a shoppable **TNGO TV Video Player**, elevating the SA–USA page for RIG's 500k+ US distributor SKU landed-price search (shipping from Custom Nation's Arizona / Las Vegas FFLs under existing export licences), and improving UX across the homepage and brand pages without harming SEO.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Unify `grok/launch-20261007`, `seo-gsc-fixes`, and `store-m1` cleanly onto one maintainable Cloudflare Worker + D1 codebase.
- Replace `/operations` with a fast, plain-English **6-screen back office** (`Inbox`, `Orders`, `Clients`, `Website`, `Store & Prices`, `Settings`) landing on `Inbox`, usable on desktop and mobile phones.
- Migrate all live operational data out of `cn_workspace_state` into normalized relational D1 tables via an idempotent, verified migration script that preserves the original `cn_workspace_state` row and `cn_workspace_backup_20261014`.
- Complete the **Store** for individual components across Jonathan's 8 shelves (Cart → Order Confirmation with mandatory legal terms acknowledgment → EFT Invoice → Client Portal & Operations Order tracking), kept invisible to the public and Google (`404`) until explicitly enabled.
- Rebuild the **CMS** from the ground up so staff can draft, preview, publish, unpublish, archive, and roll back **every** piece of public content (Homepage, all 9 brand pages, Go Custom, Specials, Hotspot banners, News with Mon–Fri scheduling & syndication, SA–USA, legal/static pages, Media Library, and TNGO Shoppable Videos) without a developer.
- Add a branded **TNGO TV Shoppable Video Player** playable on the Homepage, Brand pages, and News articles, with clickable product cards/moments.
- Upgrade `/usa` for the **RIG 500k+ SKU** US-to-SA landed-price search and highlight Custom Nation's Arizona & Las Vegas FFLs and approved US/Canada/Europe export licences.
- Preserve 100% of live SEO equity, verify client email + WhatsApp sign-in, and add Jonathan's verbatim 5-point Order & Import Acknowledgment to `/terms` and the quote/order acceptance flows.

### Non-Goals
- No third-party payment gateway or card processing (all payment is EFT via invoice `INV-<ref>`).
- No Figma-first gate (explicitly waived by Jonathan on 6 Dec 2026).
- No Odoo integration (permanently retired).
- No live production secret changes, DNS/MX edits, R2 bucket provisioning, Meta permission grants, or flipping `COMING_SOON_ONLY` / public Store visibility.

### Anti-Goals (Failure even if code works)
- Any pricing build-up, margin, distributor discount, duty, VAT, or FX breakdown shown publicly anywhere (public shows **one ZAR figure** or **Get Quote** only).
- Any banned wording anywhere public: `"Price on request"`, `"by hand"`, `"Makers"`, `"pay on delivery"`, delivery/courier choices, numeric stock counts, or any mention/image of the **Grayboe Eagle** stock. (On `/store` and CMS, `"in stock"` / `"out of stock"` also stay banned; on `/usa` RIG results, boolean `"Available in the US"` is allowed with zero stock counts.)
- Product photos placed in tile grids, used as hero backgrounds, or reused across two pages.
- Non-Custom-Nation reds or red heading text (only the `|` bar is Custom Nation red; heading words are white on dark or charcoal on white).
- Permanent deletion of business or CMS records (archive/hide only — the sole exception is the legal policy to delete client licensing uploads once a licence is issued).
- Any licensing document accessible to anyone other than `secure@customnation.co.za`.
- Any SEO regression (broken sitemap URL, multi-hop redirect, soft 404, leaking `/store` into robots/sitemap/HTML, or exposing internal TanStack route IDs as crawlable links).
- Raw stack traces, SQL errors, or filesystem paths shown in `/operations`.

---

## 3. Owner Rules & Hard Constraints

| Rule | Enforcement Mechanism |
| --- | --- |
| Brand palette & heading rule | CSS tokens (`--cn-red`, cream, charcoal/ink); `BarHeading` / `EyebrowPipe` restricts red to the `|` bar only. |
| Product photos in sliders, never tile grids or heroes; no cross-page photo reuse | CMS validation + Media Library cross-reference index warns on cross-page reuse, rejects product-tagged photos in hero slots, warns on white-bg product photos on cream/off-white panels; brand & store templates render sliders only. |
| Single ZAR price or "Get Quote"; no pricing build-up | Shared server-side formatter + banned-copy validator (`scripts/banned-copy.ts`) checked in CMS save/publish, Store save, and automated tests. |
| Hotspot banners always include full-build quote form directly under the banner | Rendered structurally by `<HotspotBannerSection>` whenever any published hotspot banner renders — impossible to omit in CMS. |
| No permanent deletes | `archived_at` / `status = 'archived'` across Orders, Enquiries, Clients, CMS records, Store products, Media, and TNGO videos. |
| Licensing files restricted to `secure@customnation.co.za` | Server-side check (`actor.email.toLowerCase() === "secure@customnation.co.za"`) on every licensing file read/download/purge endpoint; all other staff and clients receive boolean tick metadata only. |
| Email, WhatsApp, Slack, Turnstile | Preserve Cloudflare Email Sending (`EMAIL` binding as `sales@customnation.co.za` + Hostinger fallback), WhatsApp (`WHATSAPP_OTP_TEMPLATE` = live `sign_up_otp`, `WHATSAPP_QUOTE_TEMPLATE` = `cn_quote_ready`), Slack `#cn-quotes` webhook, and Turnstile verification. Never commit or log secrets. |
| Public Store hidden | Public `/store*` returns identical plain 404 as any unknown route; staff-only preview via signed-in staff session; absent from `robots.txt`, `/sitemap.xml`, and public SSR HTML. |

---

## 4. Approaches Considered & Chosen

Three approaches were evaluated:
- **Option A (Unified D1-Native Single Release):** Rebuild everything on one Cloudflare Worker + D1 stack in one monolithic pass.
- **Option B (External Headless CMS + Custom Operations):** Use Sanity/Payload for pages/news/media alongside Workers Operations. Rejected because it splits staff across two logins/dashboards, adds SaaS cost & webhook cache fragility, and cannot natively enforce Custom Nation's copy/media/hotspot/store rules.
- **Option C (D1-Native Rebuild in Two Clean Sequential Phases, Executed Straight Through — Chosen):** Single Cloudflare Worker + D1 architecture built straight through on `codex/cms-operations-store-rebuild` with unified schema and CMS v2 (avoiding throwaway adapters), checkpointed after Phase 1 and finalized after Phase 2:
  - **Phase 1:** SEO unification (`seo-gsc-fixes`), unified Relational D1 schema + idempotent migration from `cn_workspace_state`, 6-screen `/operations` shell (`Inbox`, `Orders`, `Clients`, `Store & Prices`, `Settings`, plus `Website` mounted on CMS v2), complete individual-component Store (merging `store-m1` + Cart, Terms Acknowledgment, EFT Invoice, Client Portal order tracking), updated `/terms`, and full Auth/WhatsApp/Security audit.
  - **Phase 2:** Full D1 Website CMS replacing `server/public-content.ts` and all hardcoded content (Homepage, all 9 Brand pages, Go Custom, Specials, Hotspots, News with Mon–Fri scheduling & syndication feeds + Notion importer rewired to CMS v2, SA–USA, static/legal pages, Media Library with Drive import & reuse/background guards), TNGO TV Shoppable Video Player, and Public Site + Brand + SA–USA/RIG 500k-SKU UX upgrades.

---

## 5. Phase 1 Architecture: SEO, Relational D1, Operations & Complete Store

### 5.1 SEO Preservation & Hardening
- Merge `seo-gsc-fixes` completely into `server/middleware/custom-nation-access.ts` and `scripts/seo-technical.test.mjs`.
- **Single canonical host:** `http://` and `https://www.customnation.co.za` return a single-hop `301` to `https://customnation.co.za` preserving path and query string.
- **All 25 sitemap addresses handled cleanly:**
  - `/`, `/about`, `/contact`, `/customise`, `/usa`, `/privacy`, `/terms`, `/brands`, `/news`, `/specials`, `/go-custom/actions`, `/go-custom/barrels`, `/go-custom/barreled-actions`, all 9 `/brands/<slug>` pages, and all published `/news/<slug>` articles return `200`.
  - **Terms canonicalization:** `/terms` is the canonical Terms & Conditions page; `/terms-of-use` returns a single-hop `301` to `/terms` and is excluded from `/sitemap.xml` so Google sees one canonical terms URL.
  - **Homepage `<title>`:** `Custom Nation | Precision Rifles, Custom Components & SA–USA Direct` (editable in CMS Homepage SEO settings).
- **All legacy 301 redirects** from the brief + `seo-gsc-fixes` match case-insensitively with trailing slashes stripped in one hop.
- **Stop TanStack internal route-ID crawling:** Keep the single-hop 301 mapping for leaked route IDs (`/brands_/$slug` → `/brands`, etc., never matching `/store*`) and ensure public HTML never emits crawlable links exposing `/brands_/$slug` or `/store_/$shelf`.
- **Real `404` status** for unknown routes, unknown `/specials/:slug`, unknown `/brands/:slug`, unknown `/news/:slug`, and public `/store*` (never a soft 200 404).
- **`robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`** remain at the exact same paths, keeping `/operations`, `/account`, `/auth`, `/api` blocked and `/store` completely omitted from `robots.txt` and sitemaps.

### 5.2 Relational D1 Schema, Safe Rollout & Idempotent Workspace Migration

Add strictly additive D1 migrations (`migrations/cms/0012_store_products.sql` carried from `store-m1`, plus `0013_operations_relational.sql`, `0014_store_cart_orders.sql`, `0015_cms_v2_and_tngo.sql`):

#### Engineering Calls on Rollout & Rollback Safety
- **Additive runtime bootstrap (`server/db-bootstrap.ts`) [Builder Call]:** Because `.github/workflows/deploy-live.yml` runs `wrangler deploy` without running `wrangler d1 migrations apply`, `server/db-bootstrap.ts` lazily ensures all new tables and additive columns (`CREATE TABLE IF NOT EXISTS` / guarded `ALTER TABLE`) exist on first D1 access (matching the repo's existing pattern in `server/catalogue-prices.ts`), AND ships the explicit SQL files under `migrations/cms/` for clean manual/CI application.
- **Rollback-safe mirror write [Builder Call]:** `cn_workspace_state` (plain JSON via `server/workspace-row.ts`) and `cn_workspace_backup_20261014` are never dropped. During the cutover window, operational mutations on clients, quotes, journeys, documents, receipts, and messages write primarily to the new relational tables AND best-effort mirror compatible records back to `cn_workspace_state` (capped at existing size limits), so an automatic `wrangler rollback` never strands newly created orders or clients.

#### Core Operational Tables (`0013_operations_relational.sql` & `0014_store_cart_orders.sql`)
- `cn_clients`: `id` PK, `name`, `email` UNIQUE (lowercase), `phone`, `notes`, `archived_at`, `created_at`, `updated_at`.
- `cn_orders`: Unified table for rifle quotes, brand/hotspot/SA-USA quote requests, and Store orders:
  - `id` PK, `reference` UNIQUE (e.g. `CN-2026-0042` / `ST-2026-0018`), `source` (`'quote' | 'store' | 'configurator' | 'hotspot' | 'usa' | 'brand'`), `client_id` FK → `cn_clients(id)`, `client_name`, `client_email`, `client_phone`, `title`, `status` (`'new' | 'pricing' | 'quoted' | 'accepted' | 'invoiced' | 'paid' | 'in_progress' | 'completed' | 'archived'`), `assigned_to`, `total_cents` (nullable until priced), `currency` (`'ZAR'`), `notes`, `payload_json`, `terms_accepted_at`, `terms_version`, `quoted_at`, `accepted_at`, `invoiced_at`, `paid_at`, `archived_at`, `created_at`, `updated_at`.
- `cn_order_items`: `id` PK, `order_id` FK → `cn_orders(id)`, `product_id` (nullable FK to `store_products.id`), `kind` (`'component' | 'build' | 'custom' | 'usa'`), `title`, `sku`, `spec_json`, `quantity`, `unit_price_cents` (nullable = Get Quote), `sort`.
- `cn_order_journeys`: `id` PK, `order_id` FK → `cn_orders(id)` UNIQUE, `client_id` FK → `cn_clients(id)`, `origin_region` (`'usa' | 'europe' | 'nz' | 'local'`), `current_step` (`'ordered' | 'shipped' | 'landed_ortambo' | 'dealer_saps_registry' | 'saps_271_issued' | 'licensing' | 'ready_for_collection' | 'collected'`), `checks_json`, `dealer_name`, `serials`, `travel_date`, `note`, `updated_at`, `created_at`.
  - **Journey model & legacy migration [Builder Call]:** `local` orders skip `shipped` and `landed_ortambo`. Existing 10-stage journeys in `cn_workspace_state` map deterministically to the 8-step model during migration while preserving `checks_json` (updating downloadable form checks from SAPS 217/350B to SAPS 271 while keeping `usa-order` PO outbox ticking intact).
- `cn_documents`: `id` PK, `order_id` (nullable FK), `client_id` FK → `cn_clients(id)`, `kind` (`'quote' | 'invoice' | 'delivery-note' | 'saps-271' | 'other' | 'purchase-order' | 'usa-supplier-invoice'`), `number` (e.g. `INV-CN-0042`), `title`, `amount_cents`, `tax_percent`, `tax_cents`, `due_date`, `status` (`'draft' | 'issued' | 'paid' | 'void'`), `payload_json`, `file_media_id` (optional attachment), `client_visible` (0/1), `created_by`, `created_at`, `updated_at`.
- `cn_receipts`: `id` PK, `document_id` FK → `cn_documents(id)`, `order_id`, `amount_cents`, `reference`, `recorded_by`, `created_at`.
- `cn_messages`: `id` PK, `client_id` FK → `cn_clients(id)`, `order_id` (nullable), `direction` (`'inbound' | 'outbound'`), `channel` (`'portal' | 'email' | 'whatsapp' | 'note'`), `sender_email`, `body`, `read_at`, `archived_at`, `created_at`.
- `cn_licensing_files`: `id` PK, `client_id` FK → `cn_clients(id)`, `order_id` (nullable), `category` (`'id_document' | 'competency' | 'proof_of_address' | 'safe_photos' | 'saps_271'`), `status` (`'missing' | 'received' | 'verified' | 'purged_on_issue'`), `original_name`, `content_type`, `size_bytes`, `key_id` (`'v1:vault' | 'v1:auth'`), `iv_b64`, `ciphertext_b64` (nullable — set to NULL when licence issued), `uploaded_at`, `verified_by`, `verified_at`, `purged_at`.
  - **Encryption & storage [Builder Call]:** Stay D1-only (zero new R2 bindings). Encrypt file payloads at rest with AES-256-GCM using an HKDF-derived key from `LICENSING_VAULT_KEY || AUTH_SECRET`, tagged with `key_id` so adding/rotating `LICENSING_VAULT_KEY` later never breaks older blobs. Client-side image compression targets ≤ 1.2 MB and server enforces a hard 1.4 MB raw upload cap (matching `cn_media`'s proven D1 ceiling).
  - **Strict access rule:** List endpoints return `{ id, category, status, uploaded_at, verified_at }` ONLY. Downloading `ciphertext_b64` or purging succeeds **only** when the authenticated staff email equals `secure@customnation.co.za`.
- `cn_outbox_jobs`, `cn_audit_log`, `cn_settings` (automation, invoice tax/due days, configurator terms, staff role labels, EFT banking details), plus `store_products` & `store_settings` (`0012_store_products.sql`) and `store_carts` (`0014_store_cart_orders.sql`).
- **Existing tables preserved:** `cn_workspace_state`, `cn_workspace_backup_20261014`, `cn_general_enquiries` (extended additively with `assigned_to`, `archived_at`, `staff_reply_note`), `cn_newsletter_signups`, `cn_client_sessions`, `cn_client_codes`, `cn_auth_limits`, `prices`, `price_history`, `cn_media`, `cn_editorial_records`, `cn_editorial_events`.

#### Idempotent Migration & Verification Script (`scripts/migrate-workspace-to-d1.mjs`)
- Reads the plain JSON payload from `cn_workspace_state` via `server/workspace-row.ts`, upserts every client, quote request, journey, document, receipt, message, paperwork tick, outbox job, audit entry, and settings record into the relational tables with deterministic IDs (safe to re-run repeatedly with zero duplication).
- Prints and asserts exact count parity before and after, plus reports counts for `cn_general_enquiries`, `cn_newsletter_signups`, and `cn_editorial_records`.
- Leaves `cn_workspace_state` and `cn_workspace_backup_20261014` untouched.

### 5.3 The 6-Screen `/operations` Back Office

Clean, high-contrast, scannable admin workspace using Custom Nation's cream/ink/red visual tokens (plain headings with red `|` bar — e.g. `| INBOX`, `| ORDERS` — never slogans).

1. **`Inbox` (Default landing screen `/operations`)**
   - Unified action queue aggregating:
     - General website enquiries (`cn_general_enquiries` — surfaces the 3 previously invisible enquiries immediately)
     - New quote requests (rifle configurator, brand quotes, IBI builder, hotspot full builds, SA–USA RIG requests)
     - New Store orders (pending review / EFT payment confirmation)
     - Unread client messages
   - Instant search, type filter pills (`All`, `Enquiries`, `Quotes`, `Store Orders`, `Messages`), status filter (`Needs Action`, `Assigned to Me`, `In Progress`, `Archived`), assignment dropdown, 1-click detail drawer with inline reply (email + portal message) and 1-click "Open in Orders".
   - Live count badge on the `Inbox` nav item; responsive mobile card view for phone triage.

2. **`Orders` (`/operations?tab=orders`)**
   - Unified lifecycle workspace for every quote and Store order:
     - **Stage pipeline bar:** `New` → `Quoted` → `Accepted` → `Invoiced (EFT)` → `Paid` → `In Transit / Journey` → `Ready / Collected`.
     - **Pricing panel:** Enter/adjust line prices or total ZAR (internal staff only), click **Save & Send Quote** → generates quote document, sends branded email from `sales@customnation.co.za`, sends WhatsApp `cn_quote_ready` via Cloud API (when configured), posts Slack `#cn-quotes` alert, logs audit entry.
     - **Invoicing & Payment:** Convert accepted quote or priced Store order into EFT Invoice (`INV-<ref>`) with Terms Acknowledgment record, publish to client `/account`, click **Mark Paid** (records receipt + opens/advances journey).
     - **Journey tracker:** Select origin (`USA — Arizona / Las Vegas FFL`, `Europe`, `New Zealand`, `Local`), advance step-by-step (`Ordered` → `Shipped` → `Landed at OR Tambo` → `Loaded on SAPS Registry at Partner Dealer` → `SAPS 271 Issued` → `Licensing` → `Ready for Collection` → `Collected`), record dealer name & serial numbers.
     - **Journey Notifications [Builder Call]:** Clicking **Notify Client** sends a branded status email from `sales@customnation.co.za` automatically and provides a **1-click "Send via WhatsApp" (`wa.me/<phone>?text=...`)** button prefilled with the update (preventing Meta Cloud API error 131047 outside 24h windows; automatically upgrades to Cloud API if `WHATSAPP_JOURNEY_TEMPLATE` is configured later).
     - **Documents panel:** Attach invoices, delivery notes, SAPS 271 forms, or custom PDFs/images and toggle client visibility.

3. **`Clients` (`/operations?tab=clients`)**
   - Searchable client directory (name, email, phone, order count, licensing tick badge).
   - Client detail view: contact details, order & quote history, documents, message thread, and **Licensing Paperwork Panel** (tick status only for standard staff; **Open / Download** and **Licence Issued — Purge Files** strictly authorized and shown only when signed in as `secure@customnation.co.za`).

4. **`Website` (`/operations?tab=website`)**
   - Full D1 CMS (detailed in Section 6).

5. **`Store & Prices` (`/operations?tab=store`)**
   - Compact tabbed layout replacing Prices, Configurator, `/operations/sa-usa`, and `store-m1` Store:
     - **Store Products:** Manage individual components across Jonathan's 8 shelves, Featured toggle, single ZAR price (or blank = `Get Quote`), slider images, structured specs, draft/publish/archive, live banned-copy check, Store hero/intro settings, staff **Preview Store** link, and clear hidden-status badge.
     - **Catalogue Prices:** Inline-editable ZAR price table (`prices` + versioned `price_history`) for Go Custom & `/usa`.
     - **Configurator:** Compact master-detail editor for configurator groups & options.
     - **SA–USA & RIG:** Staff-only landed-cost FX/rate card, live USD/ZAR indicator, staff landed-cost calculator, and RIG / FirearmDistributors status. (`/operations/sa-usa` redirects cleanly to `/operations?tab=store&sub=sa-usa`.)

6. **`Settings` (`/operations?tab=settings`)**
   - **Connections & Health Checks:** Live diagnostic status (`Working`, `Not Configured`, `Error`) + **Run Check** for Cloudflare Email Sending (`sales@customnation.co.za`) + Hostinger fallback, WhatsApp (`sign_up_otp` & `cn_quote_ready`), Slack `#cn-quotes`, Turnstile, RIG / FirearmDistributors API, and D1 Migration Parity.
   - **Staff Users & Roles [Builder Call]:** View authorized `CUSTOM_NATION_ADMIN_EMAILS` with configurable role labels (`Owner`, `Sales`, `Editor`) for assignment and audit trail; all authorized staff keep full Operations access except the `secure@customnation.co.za` licensing vault, which is strictly enforced server-side.
   - **Automation, Invoice & EFT Bank Settings:** Quote tax %, due days, EFT banking details, auto-publish toggles, configurator terms, USA PO outbox queue.
   - **Audit Log:** Filterable, searchable chronological log of who changed what.

**Universal Operations UX Standards:**
- All API failures render calm, plain-English staff error banners with a **Retry** button; stack traces, SQL details, and file paths go only to server logs (`observability.enabled` + traces).
- Archive/unarchive everywhere; zero hard-delete buttons.

### 5.4 Completing the Store (Individual Components + Cart → EFT Invoice)
- Carry over all of `store-m1`:
  - 8 shelves in Jonathan's exact order (`Chassis and stocks`, `Actions`, `Barrels`, `Barreled actions`, `Full rifles`, `Optics`, `Suppressors`, `Accessories`); empty shelves hidden automatically.
  - `Featured` section at the top of `/store` (grouped shelf-by-shelf) and at the top of each shelf page.
  - Product detail page with **photo slider** (never tile grids), specs list, single ZAR price or `"Get Quote"` button, and related components from the same shelf.
  - Strict banned-copy guard (`scripts/banned-copy.ts`: no VAT notes, no delivery/courier choices, no licence labels, no stock counts, no `"in stock"` / `"out of stock"`, no `"Price on request"`, `"by hand"`, `"Makers"`, or `"Grayboe Eagle"`).
  - Public `/store*` returns identical plain `404` as unknown pages; staff preview works cleanly without public leaks.
- **New Store M2–M3 functionality:**
  - **Individual-component focus:** Shelf navigation, brand filter, and component spec chips tuned for shopping individual actions, barrels, chassis/stocks, optics, suppressors, and accessories.
  - **Cart (`store_carts` + local sync):** Priced items have **Add to Cart** (quantity selector, slide-over cart drawer + `/store/cart`). Unpriced items have **Get Quote** (inline quote drawer — never mixed into a false ZAR subtotal).
  - **Checkout & Order Confirmation (`/store/checkout`):**
    - Requires client sign-in (existing email/WhatsApp OTP modal returning straight to checkout).
    - Displays order line items and **one final tax-inclusive ZAR total** (`tax_cents = 0` on Store invoices [Builder Call], matching the cart total with zero VAT build-up).
    - Displays Jonathan's **verbatim 5-point Order & Import Acknowledgment** with a required checkbox (`terms_accepted_at` + `terms_version` recorded on `cn_orders`).
    - Submitting creates a `cn_orders` record (`source = 'store'`), generates EFT invoice `INV-ST-...`, pushes it to `/account`, emails confirmation from `sales@customnation.co.za` + Slack `#cn-quotes` alert, clears the cart, and shows the Order Confirmation screen.
    - **EFT Bank Details Visibility (Owner Approved):** Show Custom Nation's EFT banking details (configured in Operations → Settings) directly on-screen to the signed-in client on checkout confirmation and `/account/documents/:id` AND include them in the emailed invoice from `sales@customnation.co.za`. Never expose bank details on any public/unauthenticated page.

### 5.5 Verbatim Mandatory Terms Update (`/terms` + Quote/Order Acceptance)
Place Jonathan's exact 5-point acknowledgment prominently at the top of `/terms` (`src/content/legal/terms-and-conditions.md` + CMS seed, `terms_version = "2026-12-06"`), keeping existing Sections 1–16 (including 9.5–9.11) intact below with a note that this acknowledgment controls for order confirmation, import permits, SAPS delivery, and refunds:

> **BEFORE CONFIRMING AND PAYING FOR YOUR ORDER, YOU ACKNOWLEDGE:**
>
> 1. Custom Nation (Pty) Ltd represents a number of brands and has export licences approved in both USA, Canada and Europe for any product we promote.
>
> 2. By Accepting this quote you acknowledge the following:
>    - a. That import permits are not controlled by our company.
>    - b. That Custom Nation and all subsidiaries & partners are not responsible for any delays in the provision of import permits. This function is the sole responsibility of the South African Police Service (SAPS).
>    - c. That the Custom Nation, its affiliates, partners & subsidiaries will not accept liability, be responsible for, or be accountable to any client who suffers a delay in the delivery of their purchased product due to the delay in provision of import permits by the SAPS.
>    - d. That once a quote is accepted and paid that no refunds are provided until the product has arrived in South Africa and has been sold to another client.
>
> 3. Import and Delivery
>    - a. ALL imports are delivered to one of our partner dealerships where they are loaded onto the SAPS Registry.
>    - b. Once the above process is completed we will be able to issue SAPS 271 forms to our clients.
>
> 4. By accepting the quote and confirming your order, you are confirming that all technical specifications of your product are correct.
>
> 5. By accepting the quote and confirming your order, you confirm that you are duly qualified to own the product and have acquired all necessary competencies.

This exact acknowledgment + mandatory checkbox is enforced on both `/account` quote acceptance and `/store/checkout` order confirmation.

### 5.6 Client Auth, WhatsApp, Email & Licensing Audit
- Verify `server/client-auth-api.ts`, `server/client-session.ts`, `server/whatsapp.ts`, `server/mailer.ts`, `server/turnstile.ts`, and `server/client-portal-api.ts`:
  - Email OTP + WhatsApp OTP (`sign_up_otp`), return-to-page (`safeNext`), rate limits, Turnstile conditional enforcement.
  - Quote-ready WhatsApp (`cn_quote_ready`) + Cloudflare Email Sending (`sales@customnation.co.za`) with Hostinger fallback.
  - Licensing upload flow in `/account` + Operations `Clients`: client uploads encrypted at rest in `cn_licensing_files`; client & standard staff see tick only; `secure@customnation.co.za` alone can download/view and click **Licence Issued — Purge Files**.

---

## 6. Phase 2 Architecture: Complete D1 Website CMS, TNGO Shoppable Player & Site / SA–USA Upgrades

### 6.1 True D1 Website CMS (`migrations/cms/0015_cms_v2_and_tngo.sql`)
Replace the half-wired `server/public-content.ts` with a real, fast D1-backed content engine:
- **Tables:**
  - `cms_documents`: `id` PK (`kind:slug`), `kind` (`'homepage' | 'brand' | 'go-custom' | 'special' | 'hotspot-banner' | 'news' | 'usa' | 'page' | 'tngo-video'`), `slug`, `title`, `status` (`'draft' | 'scheduled' | 'published' | 'archived'`), `draft_json`, `published_json`, `scheduled_at`, `source` (`'cms' | 'notion' | 'seed'`), `cms_edited` (0/1), `revision`, `published_revision`, `updated_at`, `updated_by`, `published_at`, `archived_at`.
  - `cms_revisions`: `id` PK, `document_id` FK → `cms_documents(id)`, `revision`, `action` (`'save' | 'publish' | 'schedule' | 'unpublish' | 'archive' | 'restore' | 'rollback'`), `snapshot_json`, `actor_email`, `actor_name`, `note`, `created_at`.
  - `cms_media_usage`: Maintained on every CMS & Store save (`media_src`, `entity_type`, `entity_id`, `slot`), powering instant **where-used lookup** and **cross-page duplicate photo warnings**.
  - Extend `cn_media` additively with `alt_text`, `category` (`'lifestyle' | 'product' | 'logo' | 'hotspot' | 'news'`), `has_white_bg` (0/1 auto-detected client-side on upload by corner-pixel check, editable by staff), `drive_file_id`, `archived_at`.
- **Zero-Downtime Fallback & Legacy Editorial Carry-Over:**
  - `server/public-content.ts` reads published `cms_documents` (auto-promoting any `scheduled` document whose `scheduled_at <= now`), migrates existing `cn_editorial_records` rows idempotently on bootstrap, and overlays cleanly over `staticPublishedContent()`.
  - Staff can preview drafts live via `?preview=1` (staff-session-gated).
- **Notion Importer Rewire [Builder Call]:** Rewire `server/notion-import.ts` to write imported articles into `cms_documents` + `cms_revisions` (`source = 'notion'`), skipping overwrite if `cms_edited = 1` so staff edits in Operations CMS are never clobbered.
- **Built-in Guardrails on Save & Publish:**
  - Rejects banned copy (`Price on request`, `by hand`, `Makers`, `Grayboe Eagle`, public VAT/duty/FX formulas).
  - Rejects `category = 'product'` images in Hero slots.
  - Warns if an image URL is already used on another page (`cms_media_usage`).
  - Warns if a `has_white_bg = 1` product photo is placed on a cream/off-white panel.
- **Editable Content Areas in `Operations → Website`:**
  1. **Homepage** (hero eyebrow/title/lede/lifestyle photo, mantra, intro, featured brands order, SA–USA band, configurator band, Go Custom band, featured TNGO video, SEO title/description).
  2. **All 9 Brand Pages** (unified ARC/MDT-grade editor overlaying each brand house: hero lifestyle image, intro, story, reorderable product photo sliders, specs, quote builder options, linked TNGO video(s), SEO title/description; Grayboe Eagle strictly blocked).
  3. **Go Custom** (Actions, Barrels, Barreled Actions simple cards: photo, info, single ZAR price or Get Quote, option dropdowns).
  4. **Specials** (each special + `/specials/:slug`; unknown/unpublished returns real HTTP `404`).
  5. **Hotspot Banners** (visual click-to-place pin editor, linked components; `<HotspotBannerSection>` always renders the full-build quote form directly below).
  6. **News & Syndication** (Markdown editor + live preview; Mon–Fri cadence presets in `Africa/Johannesburg` SAST time [2× Mon, Tue, Wed, Thu, Fri roundup + weekend competition line-up]; automatic `/news-sitemap.xml` update; read-only syndication feeds `/api/syndication/news.json` & `/api/syndication/news.xml` with per-article toggles for `tngo.tv`, `shotbonus.com`, `ammosync.com` and canonical `customnation.co.za` links).
  7. **SA–USA Page** (all copy, Arizona & Las Vegas FFL + approved export licences facts, steps, RIG intro — strictly guarded against margin/duty/formula copy).
  8. **Static & Legal Pages** (`/about`, `/contact`, `/terms`, `/privacy`).
  9. **Media Library** (drag-and-drop upload + Google Drive URL/file-ID import into `cn_media`, alt text, category, white-bg flag, "Where used" badges, duplicate-page warnings, Archive).
  10. **TNGO Videos** (shoppable video manager).

### 6.2 TNGO TV Shoppable Video Player
- **CMS Model (`kind = 'tngo-video'`):** `slug`, `title`, `subtitle`, `sourceType` (`'tngo' | 'hls' | 'mp4' | 'stream' | 'youtube'`), `sourceUrl`, `posterImage`, `posterAlt`, `placements[]` (`homepage`, `brand:<slug>`, `news:<slug>`), `items[]` (ordered shoppable products with optional `timecodeSeconds`, `title`, `brand`, `image`, `storeProductSlug`, `brandHref`, `priceCents`, `ctaMode`).
- **Frontend (`<TngoPlayer />`):**
  - Branded dark theater frame (`#121212`, cream typography, Custom Nation red `|` bar & active highlight, `TNGO TV` badge).
  - Supports native `<video>` (MP4 + HLS) and safe iframe embeds (TNGO TV / Cloudflare Stream / YouTube `youtube-nocookie.com`).
  - Shoppable product rail (desktop side rail / mobile swipe slider): syncs "On screen now" highlight to playback time for native video with clickable timecode jump chips, and shows the full clickable product rail for embeds.
  - **Smart CTA:** Links to Store product / Add to Cart only when Store is visible to that visitor and item is priced; otherwise opens an inline **Get Quote** drawer (prefilled with product + video context) or Brand link — never leaking `/store` URLs publicly while Store is hidden.

### 6.3 Public Site, Brand Pages & SA–USA / RIG Upgrades
- **Homepage:** Sharper rhythm, upgraded hero quick-search into `/usa?q=...#search`, optional TNGO Shoppable Showcase band when published, CMS-driven bands, automatic full-build quote forms under every hotspot banner.
- **Brand Pages (all 9):** CMS-driven overlays, upgraded touch/keyboard product sliders with slide counters & zoom modal (strictly sliders, never tile grids), inline TNGO video band when targeted, smoother quote request feedback.
- **SA–USA (`/usa`) RIG 500k-SKU Upgrade:**
  - Prominent trust bar highlighting **Group-owned FFLs in Arizona & Las Vegas**, **approved USA, Canada & Europe export licences**, **OR Tambo direct import to partner dealership SAPS Registry & SAPS 271**, and **500,000+ US distributor SKUs via RIG**.
  - Upgraded `<UsaSearch />` [Builder Call]: fetches a richer RIG batch (`limit=40`) with instant client-side category, brand, and `"Available in the US"` filter chips (never numeric stock counts), skeleton states, clean single-landed-ZAR cards (or `"Get Quote"`), and 1-click **"Request Quote for This Item"** prefilling the SKU into `cn_orders`.

---

## 7. Decisions Left to the Builder

- Exact D1 SQL column indices, internal TypeScript module boundaries, CSS file organization, and component decomposition inside `src/components/operations/` and `src/components/cms/`.
- Exact local development D1 test fixture helpers (using SQLite/D1 test harness already in `scripts/d1-sqlite.mjs`).
- Exact Playwright / `node:test` test file structure covering all acceptance criteria.

---

## 8. Acceptance & Verification Checklist

Every item must pass before merging toward `grok/launch-20261007`:
1. Staff can complete all 10 daily jobs from `/operations` (`Inbox`) in a few clicks on desktop and mobile; zero dead links; zero raw server errors.
2. Idempotent workspace migration transfers all records from `cn_workspace_state` into relational tables with verified count parity while leaving `cn_workspace_state` and `cn_workspace_backup_20261014` untouched; the 3 `cn_general_enquiries` appear in `Inbox`.
3. Store works end-to-end for individual components (8 shelves, empty shelves hidden, Featured at top, slider galleries, Cart → Checkout with verbatim 5-point Terms Acknowledgment → EFT Invoice → Client Portal `/account` & Operations `Inbox`/`Orders`); public `/store*` returns identical plain `404` and is absent from `robots.txt`, sitemaps, and public HTML.
4. Staff can draft, preview, publish, unpublish, archive, and roll back Homepage, all 9 Brand pages, Go Custom, Specials, Hotspots (auto quote form), News (Mon–Fri schedule + `/news-sitemap.xml` + syndication feeds + Notion importer rewired), SA–USA, Legal/Static pages, Media Library (with duplicate & white-bg warnings), and TNGO Shoppable Videos without a developer.
5. TNGO Shoppable Video Player works with MP4/HLS/embed URLs and clickable shoppable cards without leaking `/store` while Store is hidden.
6. All 25 sitemap addresses (with `/terms-of-use` → `/terms` 301) behave accurately; all legacy + GSC redirects return one-hop `301`; `www` and `http` return one-hop `301` to `https://customnation.co.za`; unknown pages & unknown specials return real `404`; no internal route IDs leak as crawlable links; `robots.txt` and both sitemaps serve cleanly.
7. Client sign-in works end-to-end (email OTP + WhatsApp `sign_up_otp` + return path + rate limits + Turnstile support); quote lifecycle sends email from `sales@customnation.co.za` + WhatsApp `cn_quote_ready` + Slack `#cn-quotes`; licensing file downloads/purges are strictly blocked for everyone except `secure@customnation.co.za`.
8. Zero public pricing build-ups, VAT/duty/margin figures, banned copy, or Grayboe Eagle references anywhere.
9. `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass cleanly.

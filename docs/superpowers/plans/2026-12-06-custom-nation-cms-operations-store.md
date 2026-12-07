# Custom Nation — CMS Rebuild, 6-Screen Operations, Complete Store & TNGO Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild customnation.co.za's CMS and `/operations` back office on normalized Cloudflare D1 tables, complete the individual-component Store with cart and EFT checkout, add a shoppable TNGO TV Video Player, and upgrade `/usa` (RIG 500k+ SKUs) and public pages while keeping all SEO rankings and client auth intact.

**Architecture:** Single Cloudflare Worker (`custom-nation`) + D1 (`custom-nation-d1`) + TanStack Start/Nitro stack branched from `grok/launch-20261007`. All operational records move from the `cn_workspace_state` JSON blob into relational D1 tables via an idempotent migration with rollback-safe mirror writes; all public site content moves from hardcoded files into `cms_documents` + `cms_revisions` overlaid over verified defaults; `/operations` is rebuilt into 6 focused screens landing on `Inbox`.

**Tech Stack:** TypeScript, React 19, TanStack Router/Start, Nitro Cloudflare Workers preset, Cloudflare D1, Cloudflare Email Sending (`EMAIL`), Meta WhatsApp Cloud API, Zod, Tailwind CSS v4, Lucide icons, Node `node:test`.

**Spec:** [2026-12-06-custom-nation-cms-operations-store-design.md](file:///home/antigravity/TNGO-TV/custom-nation-preview/docs/superpowers/specs/2026-12-06-custom-nation-cms-operations-store-design.md)

## Global Constraints

- Base branch is `grok/launch-20261007`; all work stays on `codex/cms-operations-store-rebuild`. Do NOT deploy manually or touch `COMING_SOON_ONLY` (remains `false` as on live).
- Brand palette: Custom Nation red only (`--cn-red`); in headings, ONLY the `|` bar is red (words white on dark, charcoal on white).
- Product photos sit in sliders only — never tile grids, never hero backgrounds, never reused across two pages.
- Public pricing: one ZAR figure or `"Get Quote"` only. Never show VAT %, duties, FX rate, margin, distributor discount, or per-part sums publicly.
- Banned copy publicly & in Store/CMS: `"Price on request"`, `"by hand"`, `"Makers"`, `"pay on delivery"`, delivery/courier choices, numeric stock counts, `"Grayboe Eagle"` (stock). Store & CMS also ban `"in stock"` / `"out of stock"`; `/usa` RIG search allows boolean `"Available in the US"` with zero counts.
- Every hotspot banner MUST render the full-build quote form directly below it automatically.
- No permanent deletes of data (archive/hide via `archived_at` / `status = 'archived'`), except purging client licensing file bytes after a licence is issued.
- Licensing file download & purge endpoints succeed ONLY when authenticated staff email === `secure@customnation.co.za`; everyone else sees tick status only.
- Public `/store*` returns identical plain `404` as any unknown route and never appears in `robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`, or public HTML.
- Preserve `cn_workspace_state` and `cn_workspace_backup_20261014` untouched; never commit or log secrets; never expose raw server errors or filesystem paths in `/operations`.
- Cloudflare Workers observability: enable `observability.enabled` and `observability.traces.enabled` in `wrangler.jsonc`; use structured JSON logging.

## Review Focus

1. **Duplicate / race-condition checkout & quote submission:** Two simultaneous Store checkout clicks or double-submitted quote forms must not create duplicate `INV-ST-...` invoices or double-empty carts — enforce idempotency / single atomic order creation in `server/store-api.ts` and test it in Task 5.
2. **Unmigrated or partially migrated live D1 on first request:** A freshly deployed Worker hitting a D1 database where `migrations/cms/0012..0015` have not yet been manually applied must not 500 — `server/db-bootstrap.ts` lazily creates missing tables/columns and `server/operations-store.ts` gracefully syncs `cn_workspace_state` on first read; tested in Task 3.
3. **Public Store leakage through TNGO Player or TanStack route manifest:** A published TNGO video on the Homepage tagging a Store product must NEVER emit `/store/...` links in public HTML while Store is hidden, and `permanentRedirect` must NEVER redirect `/store_/$shelf` (must return plain 404); tested in Tasks 1, 2, and 9.
4. **Licensing vault authorization bypass (case/spoof/client download):** A signed-in client or a non-vault staff member (e.g. `sales@customnation.co.za`) requesting `/api/operations/licensing/:id/download` or `/api/client/licensing/:id/download` must receive `403`, while `SECURE@customnation.co.za` (case-insensitive) succeeds and receives decrypted bytes; tested in Task 4.
5. **Scheduled news & Notion sync collision:** A scheduled article with `scheduled_at` in the past must auto-publish immediately on `/news`, `/api/news`, `/news-sitemap.xml`, and syndication feeds, AND a subsequent Notion import must NOT overwrite an article where `cms_edited = 1`; tested in Task 7.

---

### Task 1: SEO Hardening (`seo-gsc-fixes`), Canonical Terms (`/terms`), & Verbatim 5-Point Legal Acknowledgment

**Files:**
- Modify: `server/middleware/custom-nation-access.ts`
- Modify: `src/lib/public-seo.ts`
- Modify: `src/lib/sitemap.ts`
- Modify: `src/content/legal/terms-and-conditions.md`
- Create: `src/lib/order-terms.ts`
- Test: `scripts/seo-technical.test.mjs`, `scripts/public-seo.test.mjs`

**Interfaces:**
- Consumes: `origin/seo-gsc-fixes` redirect rules and tests.
- Produces:
  - `permanentRedirect(request: Request): Response | null` in `server/middleware/custom-nation-access.ts` (handles `http:` → `https:`, `www.customnation.co.za` → `https://customnation.co.za`, all legacy & GSC 404 301s, `/terms-of-use` → `/terms` 301, TanStack route-ID 301s excluding `/store*`, trailing slash 301s, all in one hop).
  - `ORDER_TERMS_VERSION: "2026-12-06"`, `ORDER_TERMS_HEADING`, `ORDER_TERMS_ITEMS`, `ORDER_TERMS_MARKDOWN` in `src/lib/order-terms.ts`.

- [ ] **Step 1: Write failing SEO & terms tests**

Add assertions in `scripts/seo-technical.test.mjs` covering:
- All GSC 404 redirects from `origin/seo-gsc-fixes` (`/About-us/`, `/Hardy-Rifle`, `/Quote-Hardy-Rifle/`, `/Grayboe`, `/IBI`, `/IBI/`, `/ibi-precision-barrels/`, `/Quote-IBI-Rimfire-Barrel/`, `/gallery/IBI-Barrel-Specifications-Custom-Nation.pdf`, `/Borden-Accuracy/`, `/Custom-Nation-Precision-Rifle-Works/`, `/Rifle-Components`, `/collection`)
- `/terms-of-use` and `/Terms-Of-Use/` → single-hop `301` to `/terms`
- `http://customnation.co.za/brands/mdt?a=1` and `https://www.customnation.co.za/About-us/` → single-hop `301` to `https://customnation.co.za/...`
- TanStack route IDs (`/brands_/$slug` → `/brands`, `/go-custom_/actions` → `/go-custom/actions`, `/news_/$slug` → `/news`, `/specials_/$slug` → `/specials`) while `/store_/$shelf` returns `null` (no hint that store exists)
- In `scripts/public-seo.test.mjs`: `publicSitemapXml()` excludes `/terms-of-use`, includes `/terms` and all other 24 canonical paths, and `HOME_SEO.title === "Custom Nation | Precision Rifles, Custom Components & SA–USA Direct"`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/seo-technical.test.mjs && node --test scripts/public-seo.test.mjs`
Expected: FAIL on missing redirects, `http:` redirect, `/terms-of-use` 301, and `HOME_SEO.title`.

- [ ] **Step 3: Implement SEO redirects, sitemap update, `HOME_SEO.title`, and verbatim `order-terms.ts` + `terms-and-conditions.md`**

- Update `server/middleware/custom-nation-access.ts` `LEGACY_REDIRECTS`, `routeIdPath`, and `permanentRedirect` (upgrade both `http:` on `customnation.co.za` / `www.customnation.co.za` and `www.` host to `https://customnation.co.za` in one hop; map `/terms-of-use` → `/terms`).
- Update `src/lib/public-seo.ts` `HOME_SEO.title` to `"Custom Nation | Precision Rifles, Custom Components & SA–USA Direct"` (≤ 65 chars).
- Update `src/lib/sitemap.ts` `STATIC_PATHS` to remove `/terms-of-use` (redirected to `/terms`).
- Create `src/lib/order-terms.ts` exporting `ORDER_TERMS_VERSION = "2026-12-06"` and the exact verbatim 5-point acknowledgment from Spec Section 5.5.
- Prepend the exact verbatim 5-point acknowledgment block to `src/content/legal/terms-and-conditions.md` with a 1-line note that it controls for order confirmation, SAPS import permits, partner dealership delivery, and refunds alongside Sections 1–16 below.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/seo-technical.test.mjs && node --test scripts/public-seo.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/middleware/custom-nation-access.ts src/lib/public-seo.ts src/lib/sitemap.ts src/lib/order-terms.ts src/content/legal/terms-and-conditions.md scripts/seo-technical.test.mjs scripts/public-seo.test.mjs
git commit -m "feat(seo,legal): merge GSC redirects, http/www apex 301, /terms canonical & 5-point order terms"
```

---

### Task 2: Carry Over `store-m1` Foundation & Unified Banned-Copy Guardrails

**Files:**
- Create / Port from `origin/store-m1`: `migrations/cms/0012_store_products.sql`, `public/images/store/icons/*.svg`, `server/store-api.ts`, `server/store-data.ts`, `src/lib/store.ts`, `src/lib/store-loader.ts`, `src/lib/store-seo.ts`, `src/components/store-blocks.tsx`, `src/components/store-pages.tsx`, `src/routes/store.tsx`, `src/routes/store_.$shelf.tsx`, `src/routes/store_.$shelf_.$slug.tsx`, `src/styles/store.css`
- Create: `src/lib/banned-copy.ts`, `src/lib/banned-copy.test.ts`
- Modify: `src/lib/coming-soon-gate.ts`, `src/lib/staff-preview.ts`, `src/lib/seo.ts`, `src/routes/__root.tsx`, `server/middleware/custom-nation-access.ts`, `scripts/staff-access.mjs`, `scripts/cms-api-plugin.mjs`, `scripts/d1-sqlite.mjs`, `vite.config.ts`, `src/routeTree.gen.ts`
- Test: `src/lib/store.test.ts`, `src/lib/store-gate.test.ts`, `src/lib/banned-copy.test.ts`, `scripts/store-api.test.mjs`, `scripts/store-cache.test.mjs`

**Interfaces:**
- Consumes: `origin/store-m1` 8-shelf model (`STORE_SHELVES`) and hidden store gate (`isStorePath`, `storePublicNotFound`).
- Produces:
  - `checkBannedCopy(text: string, scope: "store" | "cms" | "usa"): string[]` in `src/lib/banned-copy.ts`
  - `handleStoreApi(path, request, staff, db)` in `server/store-api.ts`
  - `STORE_SHELVES` (8 shelves in Jonathan's exact order), `StoreProduct`, `StoreSettings` in `src/lib/store.ts`

- [ ] **Step 1: Write failing banned-copy tests**

Create `src/lib/banned-copy.test.ts` asserting:
- `checkBannedCopy("Price on request", "cms")` returns violation; `"Get Quote"` passes.
- `checkBannedCopy("Crafted by hand by top Makers", "cms")` returns violations for `"by hand"` and `"Makers"`.
- `checkBannedCopy("Grayboe Eagle stock", "cms")` and `checkBannedCopy("Grayboe Eagle", "store")` return violation.
- `checkBannedCopy("15% VAT + 10% duty", "cms")` and `checkBannedCopy("In stock: 4 units", "store")` return violations.
- `checkBannedCopy("Available in the US", "usa")` passes, while `checkBannedCopy("4 units in stock", "usa")` fails.
- `checkBannedCopy("Left-handed bolt action", "store")` passes (must not false-positive `"by hand"`).

- [ ] **Step 2: Port `store-m1` files and implement `src/lib/banned-copy.ts`**

- Check out `store-m1`'s additive store files (`migrations/cms/0012_store_products.sql`, `public/images/store/icons/*`, `server/store-api.ts`, `server/store-data.ts`, `src/lib/store*.ts`, `src/components/store-blocks.tsx`, `src/components/store-pages.tsx`, `src/routes/store*.tsx`, `src/styles/store.css`, `scripts/store-*.test.mjs`) and merge `store-m1`'s gate/middleware/build hooks cleanly without overwriting Task 1's SEO changes.
- Implement `src/lib/banned-copy.ts` and wire `src/lib/store.ts` to delegate banned-copy validation to it.
- Enable `observability.traces.enabled: true` alongside `observability.enabled: true` in `wrangler.jsonc` (per Cloudflare Workers production rule).

- [ ] **Step 3: Run Store & banned-copy tests**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test src/lib/banned-copy.test.ts src/lib/store.test.ts src/lib/store-gate.test.ts scripts/store-api.test.mjs scripts/store-cache.test.mjs`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(store): port store-m1 8-shelf foundation & unified banned-copy guardrails"
```

---

### Task 3: Relational D1 Schema (`0013`–`0015`), Runtime Bootstrap & Idempotent Workspace Migration

**Files:**
- Create: `migrations/cms/0013_operations_relational.sql`
- Create: `migrations/cms/0014_store_cart_orders.sql`
- Create: `migrations/cms/0015_cms_v2_and_tngo.sql`
- Create: `server/db-bootstrap.ts`
- Create: `server/workspace-migration.ts`
- Create: `scripts/migrate-workspace-to-d1.mjs`
- Test: `scripts/workspace-migration.test.mjs`

**Interfaces:**
- Consumes: `normaliseWorkspace` from `server/workspace-row.ts`, `scripts/d1-sqlite.mjs` for testing.
- Produces:
  - `ensureRelationalSchema(db: D1Database): Promise<void>` in `server/db-bootstrap.ts` (memoized per-isolate so it runs DDL checks once per cold start; creates all `0012`–`0015` tables & adds `assigned_to`/`archived_at`/`staff_reply_note` to `cn_general_enquiries` and `alt_text`/`category`/`has_white_bg`/`drive_file_id`/`archived_at` to `cn_media` safely).
  - `mapLegacyJourneyStep(legacyStatus: string, checks?: string[]): JourneyStep` and `migrateWorkspaceToRelational(db: D1Database): Promise<MigrationParityReport>` in `server/workspace-migration.ts`.

- [ ] **Step 1: Write failing migration & bootstrap tests**

Create `scripts/workspace-migration.test.mjs` using `scripts/d1-sqlite.mjs` testing:
1. Running `ensureRelationalSchema(db)` twice on a bare DB succeeds cleanly and creates all tables (`cn_clients`, `cn_orders`, `cn_order_items`, `cn_order_journeys`, `cn_documents`, `cn_receipts`, `cn_messages`, `cn_licensing_files`, `cn_outbox_jobs`, `cn_audit_log`, `cn_settings`, `store_products`, `store_settings`, `store_carts`, `cms_documents`, `cms_revisions`, `cms_media_usage`) plus additive columns on `cn_general_enquiries` and `cn_media`.
2. Seeding `cn_workspace_state` with 2 clients, 3 quote requests, 2 legacy 10-stage journeys, 2 documents, 1 receipt, 2 messages, 2 paperwork items, 1 outbox job, 2 audit logs, plus 3 `cn_general_enquiries` and `cn_workspace_backup_20261014`, then running `migrateWorkspaceToRelational(db)` TWICE:
   - Returns `parityOk === true` with exact before/after counts matching on both runs (idempotent, zero duplicates).
   - Legacy journey steps map deterministically to the 8-step enum (`ordered`..`collected`).
   - `cn_workspace_state` and `cn_workspace_backup_20261014` rows remain bit-for-bit intact.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/workspace-migration.test.mjs`
Expected: FAIL (module not found).

- [ ] **Step 3: Create migrations `0013`–`0015`, `server/db-bootstrap.ts`, `server/workspace-migration.ts`, and `scripts/migrate-workspace-to-d1.mjs`**

- Write exact SQL schemas matching Spec Sections 5.2 and 6.1.
- Implement `ensureRelationalSchema(db)` in `server/db-bootstrap.ts` using `PRAGMA table_info(...)` guards before any additive `ALTER TABLE`.
- Implement `migrateWorkspaceToRelational(db)` in `server/workspace-migration.ts` and CLI wrapper `scripts/migrate-workspace-to-d1.mjs`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/workspace-migration.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add migrations/cms/0013_operations_relational.sql migrations/cms/0014_store_cart_orders.sql migrations/cms/0015_cms_v2_and_tngo.sql server/db-bootstrap.ts server/workspace-migration.ts scripts/migrate-workspace-to-d1.mjs scripts/workspace-migration.test.mjs
git commit -m "feat(db): additive relational D1 schema, runtime bootstrap & idempotent workspace migration"
```

---

### Task 4: Relational Operations API, Rollback-Safe Mirror, Encrypted Licensing Vault & Auth Audit

**Files:**
- Create: `server/licensing-vault.ts`
- Create: `server/operations-store.ts`
- Create: `server/operations-api.ts`
- Modify: `server/quote-api.ts`, `server/client-portal-api.ts`, `server/client-auth-api.ts`, `server/middleware/custom-nation-access.ts`, `scripts/cms-api-plugin.mjs`
- Test: `scripts/licensing-vault.test.mjs`, `scripts/operations-api.test.mjs`

**Interfaces:**
- Consumes: `ensureRelationalSchema`, `migrateWorkspaceToRelational` (Task 3), `sendMail`/`mailConfigured` (`server/mailer.ts`), `sendWhatsAppQuoteReady`/`whatsappConfigured`/`whatsappQuoteConfigured` (`server/whatsapp.ts`), `postQuotesSlack`/`slackQuotesConfigured` (`server/slack.ts`), `turnstileSiteKey` (`server/turnstile.ts`), `ORDER_TERMS_VERSION` (Task 1).
- Produces:
  - `LICENSING_VAULT_OWNER = "secure@customnation.co.za"`, `isLicensingVaultOwner(email)`, `uploadLicensingFile(...)`, `listLicensingTicks(...)`, `downloadLicensingFile(...)`, `purgeLicensingFilesOnIssue(...)` in `server/licensing-vault.ts`.
  - `handleOperationsApi(path, request, staff, db, env)` in `server/operations-api.ts` covering:
    - `GET /api/operations/inbox` (unified enquiries + quotes + store orders + unread messages + badge counts)
    - `POST /api/operations/inbox/action` (assign, reply via email+portal, status update, archive/unarchive)
    - `GET /api/operations/orders`, `GET /api/operations/orders/:id`, `POST /api/operations/orders/action` (price & send quote [email + WhatsApp `cn_quote_ready` + Slack], create EFT invoice, mark paid, update 8-step journey + Email notify + return prefilled `wa.me` URL, attach document, archive)
    - `GET /api/operations/clients`, `GET /api/operations/clients/:id`, `POST /api/operations/clients/action`
    - `GET /api/operations/licensing/:id/download`, `POST /api/operations/licensing/:id/purge` (strictly `secure@customnation.co.za` only)
    - `GET /api/operations/settings`, `POST /api/operations/settings`, `POST /api/operations/health-check` (live connection checks + migration parity), `GET /api/operations/audit`
  - Client portal additions in `server/client-portal-api.ts`: `POST /api/client/licensing/upload`, mandatory `termsAccepted: true` + `termsVersion` on quote acceptance, and returning EFT banking details on `/api/client/documents/:id` (signed-in client only!).

- [ ] **Step 1: Write failing licensing vault & Operations API tests**

Create `scripts/licensing-vault.test.mjs` testing:
- Uploading a client licensing file encrypts bytes at rest (stored `ciphertext_b64` does not contain plaintext), rejects > 1.4 MB, returns tick-only metadata in `listLicensingTicks`.
- `downloadLicensingFile` rejects `sales@customnation.co.za` and the client themselves with `403`, succeeds for `SECURE@customnation.co.za` (case-insensitive) returning exact original bytes.
- `purgeLicensingFilesOnIssue` succeeds only for `secure@customnation.co.za`, wipes `ciphertext_b64` to `NULL`, sets `status = 'purged_on_issue'`, and writes an audit entry.

Create `scripts/operations-api.test.mjs` testing:
- Unified Inbox returns all 3 `cn_general_enquiries` + quotes + store orders + unread client messages, supports filtering/assignment/archive, and never returns raw SQL/stack traces on error.
- Order lifecycle: quote request → price & send quote → client accepts (rejected without `termsAccepted: true`, succeeds with `termsAccepted: true` & `ORDER_TERMS_VERSION`) → EFT invoice created → mark paid → journey advances (`local` skips `shipped`/`landed_ortambo`, `usa` includes all 8 steps) → `wa.me` link returned for journey update.
- Settings health-check returns structured status (`working | not_configured | error`) without leaking any secret value.
- Rollback-safe mirror write updates `cn_workspace_state` cleanly without dropping existing keys.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/licensing-vault.test.mjs scripts/operations-api.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `server/licensing-vault.ts`, `server/operations-store.ts`, `server/operations-api.ts`, and wire portal/quote/auth/middleware**

- Implement AES-256-GCM HKDF encryption in `server/licensing-vault.ts` (`LICENSING_VAULT_KEY || AUTH_SECRET`, key-versioned).
- Implement relational CRUD + mirror-write helper + unified Inbox/Orders/Clients/Settings/Audit in `server/operations-store.ts` and `server/operations-api.ts` with calm plain-English error mapper and structured JSON error logs.
- Audit and wire `server/client-auth-api.ts` (verify `sign_up_otp` WhatsApp, email OTP, `safeNext`, rate limits, Turnstile), `server/quote-api.ts`, and `server/client-portal-api.ts` (syncing seamlessly with relational tables + `cn_workspace_state` mirror, enforcing `ORDER_TERMS_VERSION` on quote acceptance, exposing configured EFT bank details ONLY to authenticated document owners).
- Mount `handleOperationsApi` in `server/middleware/custom-nation-access.ts` and `scripts/cms-api-plugin.mjs` (local dev parity).

- [ ] **Step 4: Run all backend tests**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/licensing-vault.test.mjs scripts/operations-api.test.mjs scripts/client-auth-api.test.mjs scripts/quote-workflow.test.mjs scripts/whatsapp-quote-ready.test.mjs scripts/mailer-cloudflare.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/ scripts/
git commit -m "feat(ops): relational Operations API, rollback-safe mirror & secure@ encrypted licensing vault"
```

---

### Task 5: Store Completion (Individual Components Cart, Mandatory Terms Checkout, EFT Invoice & Client Portal Upgrades)

**Files:**
- Modify: `server/store-api.ts`
- Modify: `src/lib/store.ts`
- Modify: `src/components/store-blocks.tsx`
- Modify: `src/components/store-pages.tsx`
- Create: `src/components/store-cart.tsx`
- Create: `src/routes/store_.cart.tsx`
- Create: `src/routes/store_.checkout.tsx`
- Modify: `src/components/client-portal.tsx`
- Modify: `src/routes/account_.documents.$id.tsx`
- Modify: `src/styles/store.css`
- Modify: `src/routeTree.gen.ts`
- Test: `scripts/store-checkout.test.mjs`

**Interfaces:**
- Consumes: `ORDER_TERMS_VERSION`, `ORDER_TERMS_ITEMS` (Task 1), `createStoreOrderInRelational` & EFT settings from `server/operations-store.ts` (Task 4), `useClientSession` / sign-in modal (`src/components/client-auth.tsx`).
- Produces:
  - `/api/store/cart` (`GET`, `POST`, `PATCH`, `DELETE`) & `POST /api/store/checkout` (requires signed-in client + `termsAccepted: true` + `termsVersion === ORDER_TERMS_VERSION` + optional `idempotencyKey`; creates tax-inclusive `tax_cents = 0` `INV-ST-...` EFT invoice; public returns `404` when store is hidden).
  - Store UI: component brand filter & spec chips, Cart Drawer, `/store/cart`, `/store/checkout`, EFT Order Confirmation screen.
  - Upgraded `/account` portal: verbatim 5-point terms acknowledgment on quote acceptance, 8-step journey tracker, encrypted licensing upload with tick-only status, and signed-in EFT banking details on `/account/documents/:id`.

- [ ] **Step 1: Write failing Store cart & checkout tests**

Create `scripts/store-checkout.test.mjs` testing:
1. Public unauthenticated `GET /store/cart`, `GET /store/checkout`, `POST /api/store/checkout` return plain `404` while store is hidden.
2. Signed-in staff/client preview: add priced component to cart → attempt checkout without `termsAccepted: true` returns `400` → checkout with `termsAccepted: true` and `idempotencyKey`:
   - Creates `cn_orders` (`source = 'store'`) + `cn_order_items` + EFT invoice (`INV-ST-...`, `tax_cents = 0`, `amount_cents === cart total`).
   - Re-submitting with the same `idempotencyKey` returns the existing order/invoice without creating a duplicate.
   - Rejects adding an unpriced (`price_cents === null`) product to cart (must use Get Quote).
   - Cart is emptied after checkout; order appears in Operations `Inbox` and `Orders`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/store-checkout.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement Store Cart, Checkout, Component Filters & Client Portal Upgrades**

- Add cart & idempotent checkout endpoints to `server/store-api.ts` (generating `INV-ST-...` with `tax_cents = 0`, emailing client & staff, alerting Slack `#cn-quotes`, recording `terms_accepted_at` & `terms_version`).
- Build `src/components/store-cart.tsx`, `src/routes/store_.cart.tsx`, `src/routes/store_.checkout.tsx`, and enhance `src/components/store-pages.tsx` / `store-blocks.tsx` with individual-component brand filters, spec chips, slider galleries, and Cart Drawer.
- Update `src/components/client-portal.tsx` and `src/routes/account_.documents.$id.tsx` with verbatim 5-point terms checkbox on quote acceptance, on-screen EFT bank details (for signed-in owners when configured in Settings), 8-step journey view, and encrypted licensing file upload (auto-compressing images ≤ 1.2 MB client-side, showing tick-only status).
- Update `src/routeTree.gen.ts` with `/store/cart` and `/store/checkout` (and verify `coming-soon-gate.ts` covers `/store/*` cleanly).

- [ ] **Step 4: Run Store & checkout tests**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/store-checkout.test.mjs scripts/store-api.test.mjs src/lib/store.test.ts src/lib/store-gate.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/store-api.ts src/lib/store.ts src/components/store-* src/routes/store* src/components/client-portal.tsx 'src/routes/account_.documents.$id.tsx' src/styles/store.css src/routeTree.gen.ts scripts/store-checkout.test.mjs
git commit -m "feat(store,portal): individual-component cart, mandatory terms checkout, EFT invoice & licensing upload"
```

---

### Task 6: New 6-Screen `/operations` Back Office (Inbox, Orders, Clients, Store & Prices, Settings)

**Files:**
- Create: `src/components/operations/operations-shell.tsx`
- Create: `src/components/operations/inbox-view.tsx`
- Create: `src/components/operations/orders-view.tsx`
- Create: `src/components/operations/clients-view.tsx`
- Create: `src/components/operations/store-prices-view.tsx`
- Create: `src/components/operations/settings-view.tsx`
- Create: `src/styles/operations-v2.css`
- Modify: `src/routes/operations.tsx`
- Modify: `src/routes/operations_.sa-usa.tsx` (clean redirect to `/operations?tab=store&sub=sa-usa`)
- Modify: `src/components/portal-shell.tsx` (remove dead `/operations/enquiries` link)
- Modify: `CHECKPOINT.md` (Phase 1 checkpoint)
- Test: `scripts/operations-ui-guards.test.mjs`

**Interfaces:**
- Consumes: `/api/operations/*` (Task 4), `/api/store/admin/*` (Tasks 2 & 5), `/api/prices` (`server/prices-api.ts`), `/api/usa/rates` (`server/landed-cost-api.ts`).
- Produces:
  - 6-item Operations navigation: `Inbox` (default landing + unread count badge), `Orders`, `Clients`, `Website` (mounts CMS Studio in Task 8), `Store & Prices`, `Settings`.
  - Plain-English `formatStaffError(err)` helper ensuring zero raw stack traces or file paths ever render in UI.

- [ ] **Step 1: Write failing Operations UI contract tests**

Create `scripts/operations-ui-guards.test.mjs` asserting:
- `operations-shell.tsx` defines exactly 6 menu items (`Inbox`, `Orders`, `Clients`, `Website`, `Store & Prices`, `Settings`) with `Inbox` as default.
- Zero references to dead `/operations/enquiries` anywhere in `src/`.
- Zero slogan titles (`A CLEARER PICTURE`, `PERSONAL CONNECTIONS`, `KEEP THE JOURNEY CLEAR`) anywhere in `src/routes/operations.tsx` or `src/components/operations/`.
- `formatStaffError` strips file paths (`/home/...`, `at foo.ts:12`) and SQL errors into calm plain-English retryable text.

- [ ] **Step 2: Implement the 6-screen `/operations` components & styles**

- Build `operations-shell.tsx`, `inbox-view.tsx`, `orders-view.tsx`, `clients-view.tsx`, `store-prices-view.tsx` (sub-tabs: Store Products, Catalogue Prices, Configurator, SA–USA & RIG), `settings-view.tsx` (live connection health checks, staff role tags, EFT bank details, invoice/automation rules, outbox queue, audit log), and `src/styles/operations-v2.css` (responsive mobile cards for Inbox/Orders/quick replies, crisp desktop workspace, red `|` bar headings).
- Rewire `src/routes/operations.tsx` and redirect `src/routes/operations_.sa-usa.tsx` → `/operations?tab=store&sub=sa-usa`. Remove dead `/operations/enquiries` link from `src/components/portal-shell.tsx`.

- [ ] **Step 3: Run typecheck & tests**

Run: `npm run typecheck && node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/operations-ui-guards.test.mjs`
Expected: PASS.

- [ ] **Step 4: Update `CHECKPOINT.md` (Phase 1 complete) & Commit**

```bash
git add src/components/operations/ src/styles/operations-v2.css src/routes/operations.tsx src/routes/operations_.sa-usa.tsx src/components/portal-shell.tsx scripts/operations-ui-guards.test.mjs CHECKPOINT.md
git commit -m "feat(ops): rebuild /operations into 6-screen back office (Inbox, Orders, Clients, Store & Prices, Settings)"
```

---

### Task 7: Phase 2 — CMS v2 Engine, Real `public-content.ts`, Media Library + Google Drive Import, News Syndication & Notion Rewire

**Files:**
- Create: `src/lib/cms-v2-types.ts`
- Create: `server/cms-v2.ts`
- Create: `server/syndication-api.ts`
- Modify: `server/public-content.ts`
- Modify: `server/media-api.ts`
- Modify: `server/news-api.ts`
- Modify: `server/notion-import.ts`
- Modify: `server/middleware/custom-nation-access.ts`
- Modify: `scripts/cms-api-plugin.mjs`
- Test: `scripts/cms-v2.test.mjs`, `scripts/media-library.test.mjs`, `scripts/syndication-news.test.mjs`

**Interfaces:**
- Consumes: `cms_documents`, `cms_revisions`, `cms_media_usage` (Task 3), `checkBannedCopy` (Task 2), `staticPublishedContent` (`src/lib/static-published-content.ts`).
- Produces:
  - `handleCmsV2Api(path, request, staff, db)` in `server/cms-v2.ts`: list/get/save-draft/publish/schedule/unpublish/archive/restore/revisions/rollback for all 9 kinds (`homepage`, `brand`, `go-custom`, `special`, `hotspot-banner`, `news`, `usa`, `page`, `tngo-video`), enforcing banned-copy rejection, product-photo-in-hero rejection, cross-page duplicate-image warnings, and white-bg-on-cream warnings.
  - `publicPublishedContent(options?: { previewDrafts?: boolean })` in `server/public-content.ts` overlaying published (or staff-preview draft) `cms_documents` over verified defaults AND auto-promoting scheduled docs where `scheduled_at <= now`.
  - Media Library API extensions in `server/media-api.ts`: `GET /api/media` (with usage count & `usedOn[]` pages), `PATCH /api/media/:id` (alt text, category, white-bg flag, archive), `POST /api/media/import-drive` (import from Google Drive share URL or file ID with magic-byte validation).
  - Public syndication feeds in `server/syndication-api.ts`: `GET /api/syndication/news.json` and `GET /api/syndication/news.xml` (filterable by `?partner=tngo|shotbonus|ammosync`, canonical `https://customnation.co.za/news/<slug>` links).

- [ ] **Step 1: Write failing CMS v2, Media Library, Syndication & Notion-collision tests**

Create `scripts/cms-v2.test.mjs`, `scripts/media-library.test.mjs`, and `scripts/syndication-news.test.mjs` testing:
1. Saving a draft does not affect `publicPublishedContent()` until published (unless `previewDrafts: true`).
2. Publishing updates `publicPublishedContent()` immediately for Homepage, Brand page, Go Custom, Special, Hotspot banner, News, SA–USA, Legal page, and TNGO video; unpublishing/archiving hides it; rollback restores prior revision cleanly.
3. Guardrails: banned copy (`"Price on request"`, `"Grayboe Eagle"`, `"by hand"`, `"Makers"`, VAT/duty formulas) is rejected with `400`; `category = 'product'` image in hero slot is rejected; reusing an image across two pages returns a `warnings[]` item; white-bg product image on cream surface returns a `warnings[]` item.
4. Scheduled news (`scheduled_at` in the past) auto-publishes on read; syndication JSON & RSS 2.0 XML include only articles enabled for that partner with canonical `customnation.co.za` URLs.
5. Notion importer writes into `cms_documents` + `cms_revisions` AND skips overwriting any article with `cms_edited = 1`.
6. Media Library tracks `cms_media_usage`, supports updating alt/category/white-bg/archive, and validates Drive import URL parsing & image magic bytes.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/cms-v2.test.mjs scripts/media-library.test.mjs scripts/syndication-news.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement CMS v2 engine, `public-content.ts`, Media Library, Syndication & Notion rewire**

- Implement `src/lib/cms-v2-types.ts`, `server/cms-v2.ts`, `server/syndication-api.ts`, and update `server/public-content.ts`, `server/media-api.ts`, `server/news-api.ts`, `server/notion-import.ts`, `server/middleware/custom-nation-access.ts`, and `scripts/cms-api-plugin.mjs`.

- [ ] **Step 4: Run CMS, Media, Syndication & Notion tests**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/cms-v2.test.mjs scripts/media-library.test.mjs scripts/syndication-news.test.mjs scripts/notion-import.test.mjs scripts/news-media.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/cms-v2-types.ts server/ scripts/
git commit -m "feat(cms): full D1 CMS v2 engine, media library with Drive import, news syndication & Notion rewire"
```

---

### Task 8: Operations → Website CMS Studio (`src/components/cms/*`)

**Files:**
- Create: `src/components/cms/cms-studio.tsx`
- Create: `src/components/cms/cms-toolbar.tsx` (Status badge, Save Draft, Preview Live `?preview=1`, Publish, Schedule SAST, Unpublish, Archive, History & Rollback drawer, Guardrail warnings banner)
- Create: `src/components/cms/cms-page-editors.tsx` (Homepage, all 9 Brand pages, Go Custom, Specials, SA–USA, Static/Legal pages)
- Create: `src/components/cms/cms-hotspot-editor.tsx` (Visual click-to-place pin editor)
- Create: `src/components/cms/cms-news-editor.tsx` (Markdown + live preview + Mon–Fri SAST cadence presets + syndication toggles)
- Create: `src/components/cms/cms-media-library.tsx` (Drag-and-drop upload with client corner-pixel white-bg detection + Google Drive import + where-used + duplicate warnings)
- Create: `src/components/cms/cms-tngo-editor.tsx` (TNGO shoppable video & timed product tag editor)
- Modify: `src/components/operations/operations-shell.tsx` (mount `<CmsStudio />` in the `Website` tab)
- Test: `scripts/cms-editor-validation.test.mjs`

**Interfaces:**
- Consumes: `/api/cms/v2/*` & `/api/media*` (Task 7), `CmsDocumentKind` (`src/lib/cms-v2-types.ts`), `STORE_SHELVES` (`src/lib/store.ts`).
- Produces: Complete self-service Website CMS inside `Operations → Website` covering all 10 content areas from Spec Section 6.1.

- [ ] **Step 1: Write failing CMS studio helper tests**

Create `scripts/cms-editor-validation.test.mjs` testing:
- Mon–Fri SAST cadence date-slot helper produces valid `Africa/Johannesburg` (+02:00) ISO timestamps for Monday #1, Monday #2, Tuesday, Wednesday, Thursday, and Friday Roundup.
- Google Drive URL parser extracts valid file IDs from `/file/d/<id>/view`, `open?id=<id>`, and raw IDs while rejecting invalid URLs.
- White-background heuristic helper flags pure-white corner samples (`rgb >= 245`) as `hasWhiteBg = true` and dark/field photos as `false`.

- [ ] **Step 2: Implement CMS Studio components & mount in `Operations → Website`**

- Implement `cms-studio.tsx`, `cms-toolbar.tsx`, `cms-page-editors.tsx`, `cms-hotspot-editor.tsx`, `cms-news-editor.tsx`, `cms-media-library.tsx`, `cms-tngo-editor.tsx`, and mount `<CmsStudio />` in `operations-shell.tsx`.

- [ ] **Step 3: Run typecheck & CMS helper tests**

Run: `npm run typecheck && node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/cms-editor-validation.test.mjs`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/components/cms/ src/components/operations/operations-shell.tsx scripts/cms-editor-validation.test.mjs
git commit -m "feat(cms-ui): full Website CMS Studio, Media Library, Hotspot & TNGO Video editors"
```

---

### Task 9: TNGO TV Shoppable Video Player (`src/components/tngo-player.tsx`)

**Files:**
- Create: `src/lib/tngo-player.ts`
- Create: `src/components/tngo-player.tsx`
- Create: `src/styles/tngo-player.css`
- Test: `src/lib/tngo-player.test.ts`

**Interfaces:**
- Consumes: `TngoVideoDoc`, `TngoShoppableItem` (`src/lib/cms-v2-types.ts`), `money` (`src/lib/workspace.ts`), Store cart context (`src/components/store-cart.tsx`), Quote request modal/API (`/api/quote-requests`).
- Produces:
  - `resolveVideoEmbed(sourceType, sourceUrl)` & `resolveShoppableAction(item, { storeVisible })` in `src/lib/tngo-player.ts`
  - `<TngoPlayer video={...} storeVisible={...} />` in `src/components/tngo-player.tsx`

- [ ] **Step 1: Write failing TNGO Player logic tests**

Create `src/lib/tngo-player.test.ts` testing:
1. `resolveVideoEmbed` normalizes YouTube URLs to `https://www.youtube-nocookie.com/embed/...`, accepts MP4/HLS native video URLs and HTTPS TNGO/Stream embeds, and rejects `javascript:` or non-HTTPS URLs.
2. `resolveShoppableAction(item, { storeVisible: false })` NEVER returns any `/store` href even when `storeProductSlug` is set — always falls back to `"Get Quote"` or `brandHref`.
3. `resolveShoppableAction(item, { storeVisible: true })` returns `"add-to-cart"` + `/store/...` when `storeProductSlug` & `priceCents` are present, and `"quote"` when `priceCents` is null.
4. `activeItemAtTime(items, currentTimeSeconds)` selects the right timestamped product card for native video playback.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test src/lib/tngo-player.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/tngo-player.ts`, `src/components/tngo-player.tsx`, and `src/styles/tngo-player.css`**

- Dark `#121212` theater frame, Custom Nation red `|` bar & active highlight, `TNGO TV` badge, native `<video>` with timecode sync + clickable jump chips, safe iframe embeds, responsive shoppable product rail (side rail on desktop, swipeable slider on mobile), inline **Get Quote** drawer (submitting straight to `/api/quote-requests` with video + product context), and Add-to-Cart action when Store is visible.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test src/lib/tngo-player.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/tngo-player.ts src/components/tngo-player.tsx src/styles/tngo-player.css src/lib/tngo-player.test.ts
git commit -m "feat(tngo): add TNGO TV Shoppable Video Player with timed product rail & safe store gating"
```

---

### Task 10: Wire All Public Pages to CMS v2 + Public Site, Brand Sliders & SA–USA / RIG 500k-SKU Upgrades

**Files:**
- Modify: `src/routes/__root.tsx` (pass staff preview `?preview=1` flag & CMS v2 published content)
- Modify: `src/routes/index.tsx`, `src/components/public-home-view.tsx`, `src/components/home-story-bands.tsx`
- Modify: `src/routes/brands_.$slug.tsx`, `src/components/house-blocks.tsx` (CMS brand overlay, upgraded keyboard/touch slider + lightbox, inline TNGO player mount, zero tile grids)
- Modify: `src/routes/go-custom_.actions.tsx`, `src/routes/go-custom_.barrels.tsx`, `src/routes/go-custom_.barreled-actions.tsx`, `src/components/go-custom-page.tsx`
- Modify: `src/routes/specials.tsx`, `src/routes/specials_.$slug.tsx`, `src/components/specials-page.tsx` (CMS-driven + real HTTP 404 for unknown/unpublished slugs)
- Modify: `src/components/hotspot-banner.tsx` (guarantee full-build quote form renders directly underneath every banner)
- Modify: `src/routes/news.tsx`, `src/routes/news_.$slug.tsx`, `src/components/news-page.tsx` (inline TNGO player support)
- Modify: `src/routes/about.tsx`, `src/routes/contact.tsx`, `src/routes/terms.tsx`, `src/routes/privacy.tsx` (CMS-editable Markdown with static fallback)
- Modify: `src/components/usa-page.tsx`, `src/components/usa-search.tsx`, `server/usa-search-api.ts`, `src/styles/usa-page.css` (Arizona & Las Vegas FFL + approved USA/Canada/Europe export licences trust strip, `limit=40` RIG search with client-side brand/category/`"Available in the US"` filter chips, clean single-ZAR landed cards or `"Get Quote"`, 1-click **"Request Quote for This Item"** into `cn_orders`)
- Test: `scripts/public-cms-wiring.test.mjs`, `src/lib/usa-buy-shell.test.ts`, `src/lib/brand-house-pages.test.ts`, `src/lib/hotspot-banner.test.ts`

**Interfaces:**
- Consumes: `publicPublishedContent` (Task 7), `<TngoPlayer />` (Task 9), `/api/quote-requests` (Task 4).
- Produces: 100% CMS-editable public site + upgraded `/usa` RIG 500k-SKU search + upgraded sliders + TNGO shoppable placements across Homepage, Brand pages, and News.

- [ ] **Step 1: Write failing public CMS wiring & `/usa` upgrade tests**

Create `scripts/public-cms-wiring.test.mjs` testing:
- Published CMS edits to Homepage, a Brand page (`mdt`), Go Custom, a Special, SA–USA, and `/terms` override the static fallbacks cleanly.
- Unknown `/specials/does-not-exist` returns `404` (never soft 200).
- Hotspot banner component structurally renders the full-build quote form for every banner.
- `/usa` search normalizer supports `limit=40` batch filtering by brand, category, and `"Available in the US"` while never exposing duty %, VAT %, FX rate, margin, or numeric stock counts.
- No public brand page mentions `"Grayboe Eagle"` or `"Price on request"`.

- [ ] **Step 2: Wire all public routes & implement Brand slider, Homepage, and SA–USA / RIG upgrades**

- Wire every public route & component to consume CMS v2 published content (and `?preview=1` draft banner for signed-in staff).
- Upgrade `<HouseSlider>` / brand sliders with crisp counter, keyboard arrow navigation, touch swipe, and lightbox zoom (strictly sliders, never tile grids).
- Upgrade `/usa` (`usa-page.tsx`, `usa-search.tsx`, `server/usa-search-api.ts`) with Arizona & Las Vegas FFL + approved export licences facts, `limit=40` RIG query, brand/category/`"Available in the US"` filter chips, and 1-click **"Request Quote for This Item"** modal/action.
- Mount `<TngoPlayer />` on Homepage, Brand pages, and News articles wherever a published TNGO video targets that placement (passing `storeVisible={false}` for public visitors while Store is hidden).

- [ ] **Step 3: Run public wiring, brand, hotspot & USA tests**

Run: `node --experimental-strip-types --import ./scripts/node-test-hooks.mjs --test scripts/public-cms-wiring.test.mjs src/lib/usa-buy-shell.test.ts src/lib/usa-live-prices.test.ts src/lib/brand-house-pages.test.ts src/lib/hotspot-banner.test.ts src/lib/house-launch.test.ts src/lib/go-custom-cards.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/ server/usa-search-api.ts scripts/public-cms-wiring.test.mjs
git commit -m "feat(site,usa): wire all public pages to CMS v2, mount TNGO Player & upgrade SA-USA RIG search"
```

---

### Task 11: Full Verification Suite, Build Check, Acceptance Audit & Final Checkpoint

**Files:**
- Modify: `package.json` (ensure `npm test` runs all new test suites automatically)
- Modify: `CHECKPOINT.md` (complete verification log & migration instructions for review thread)

- [ ] **Step 1: Register all new test files in `package.json` `scripts.test` and run full verification**

Run:
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run deploy:check
```
Expected: ALL exit 0 with zero type errors, zero lint errors, all tests passing, clean Nitro Cloudflare bundle in `.output/server/wrangler.json`, and clean `wrangler deploy --dry-run`.

- [ ] **Step 2: Run full acceptance & security audit checks**

Verify against every box in Spec Section 8:
- Inspect built SSR/client assets to confirm `/store` does NOT leak into public HTML, `robots.txt`, or `/sitemap.xml`.
- Confirm zero secrets printed or committed (`git diff origin/grok/launch-20261007` scan).
- Confirm `COMING_SOON_ONLY` is unchanged (`false`), `cn_workspace_state` & `cn_workspace_backup_20261014` are untouched, and `secure@customnation.co.za` is strictly enforced server-side.

- [ ] **Step 3: Update `CHECKPOINT.md` & Commit**

```bash
git add package.json CHECKPOINT.md
git commit -m "chore: wire full test suite & final verification checkpoint"
```

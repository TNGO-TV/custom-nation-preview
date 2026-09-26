# Custom Nation — Odoo stack blueprint (2026-09-26)

**Host:** https://tngo-tv.odoo.com  
**Company:** Custom Nation — id **2** only  
**Isolation HARD:** never write TNGo Media (1) or Shot Bonus (3) company/website/journals/products.

## What we use (back office)

| Layer | Odoo apps | Role for CN |
|---|---|---|
| **Books** | Accounting / Invoicing + `l10n_za` | ZAR books, ZA VAT, invoices, bank — replaces QBO |
| **Sales** | Sales (`sale_management`) | Quotes & orders for configured rifles |
| **Inventory** | Inventory (`stock`) + warehouse **CN** | Parts & finished rifles |
| **Purchase** | Purchase | Stock / barrels / actions from suppliers |
| **Manufacturing** | MRP | Optional BOM assemble of a configured build |
| **Product Configurator** | Product attributes + optional products + Product/Sale Matrix | Rifle builder options (calibre, barrel, stock, chassis, trigger, optic rail…) |

## What we do **not** use

- **Odoo Website / eCommerce storefront** — customnation.co.za stays the public face (Coming Soon / Worker). No CN website on this Odoo DB (removed website id 2).
- Do not point `customnation.co.za` at Odoo Website.

## Customise package (Studio / custom)

Jonathan has full customise access. Pattern:

1. **Native first** — product attributes, attribute values, optional products, matrix on `product.template` for each rifle platform.
2. **Studio on top** — CN-only fields (e.g. serial, FFL path, USA landed cost refs) on product / sale order — always with company Custom Nation.
3. **Custom module later** (when needed) — `custom_nation_*` addon for rifle rules (incompatible option pairs, craft photo refs) that Sales Matrix cannot express; develop against Odoo builds, do not fork core.
4. **Bridge** — Worker/Ops may later push/pull quotes & products via JSON-RPC scoped with `allowed_company_ids: [2]` only. No QBO/Zoho.

## Rifle configurator path (easier now)

1. One **configurable product** per platform (e.g. chassis family), `has_configurable_attributes=True`.
2. Attributes = builder steps (action, barrel length, calibre, stock/chassis, trigger, brake, paint).
3. Optional products = add-ons (scope rings, bipod) via `optional_product_ids`.
4. Sale Matrix for staff quoting; public UI stays on customnation.co.za calling Odoo APIs later if desired.
5. Rules / exclusions → Studio then thin custom module.

## Done so far (2026-09-26)

- Company 2: name, ZAR, ZA country, website+email contact fields.
- Apps installed (DB feature flags; data still company-scoped): eCommerce module present but **no CN website**; stock, website_sale_stock, purchase, mrp, product_matrix, sale_product_matrix.
- Warehouse **Custom Nation** / code `CN` (id 2).
- CN Odoo website **removed** (user: no website).
- TNGo TV website + TNGo/SB company records verified unchanged after each step.
- **Books CoA for CN:** DONE 2026-09-26 — ZA package, 124 accounts, journals INV BILL BNK1 MISC EXCH CABA STJ TAX. TNGo/SB unchecked during load.

## Next

1. Finish ZA chart of accounts for company 2 via Accounting UI (Custom Nation company only).
2. Seed one sample configurable rifle product under company 2 (attributes skeleton) — after Books.
3. Studio pass for CN sale-order fields when Jonathan is ready.

## Product Matrix on brand pages (Jonathan 2026-09-26)

**HARD:** Product Matrix is the source of truth for **each brand/house page** on customnation.co.za (public Worker), not only back-office Sales quotes.

### Pattern
- One configurable `product.template` (or matrix family) **per brand platform** under company **Custom Nation (2)** only.
- Brand page UI reads attribute lines / values / matrix combinations from Odoo (API later) or a synced snapshot — **does not invent a parallel option tree in page code**.
- Optional products = brand-page add-ons (same `optional_product_ids` path).
- Customise package / Studio: brand-specific rules stay on the product, then thin custom module if exclusions need code.
- **No Odoo Website** storefront — brand pages stay on the Worker; Matrix data lives in Odoo Books/Sales company 2.

### Do not
- Touch TNGo Media or Shot Bonus products/companies.
- Reintroduce Odoo website for CN.


## Public URL rules (Jonathan 2026-09-26) — HARD

- **Own domain only:** `https://customnation.co.za/...` (and existing Ops paths on that host).
- **Proper page directory:** TanStack file routes under `src/routes/` — `/brands`, `/brands/$slug`, `/usa`, `/customise`, `/operations`, …
- **No HashRouter:** never `/#/brands/...` or hash navigation for brand/matrix pages.
- **No Odoo-branded public links:** never expose `*.odoo.com`, `*-odoo-*`, or `*.workers.dev` as the link people use.
- Odoo (`tngo-tv.odoo.com`) stays **private** JSON-RPC / JSON/2 back-office for company **2** only.
- **Product Matrix drives each `/brands/$slug` page** (Worker reads matrix identity; public UI never links out to Odoo).

## Matrix Worker bridge + quote automation (2026-09-26)

Private path-directory API on the Worker (not hash, not `/api/odoo-...`):

| Path | Auth | Role |
|---|---|---|
| `GET /api/matrix/health` | public smoke | Bridge readiness; company id **2**; no Odoo URLs in JSON |
| `GET /api/matrix/brands` | staff | `product.template` list for company **2** |
| `POST /api/matrix/quote` | staff | Create Odoo **Sales quotation** (`sale.order`) for company **2** |
| `POST /api/quote` action `send-to-odoo` | staff | Same automation intent as former send-to-quickbooks — creates `sale.order` from quote + matrix lines |

**Quote automation = Odoo Sales quotation from Product Matrix identity** (replaces QBO send-quote). Matching prefers `product.product` / `product.template` under company_id **2**. Responses return `saleOrderId` + Ops path only — never `*.odoo.com` links.

Worker secret: `CN_ODOO_API_KEY` (from VPS key store; never logged). ZA manual sync bot: `scripts/cn-odoo-matrix-sync.py` → snapshot under `~/.tngo-odoo/catalog/cn-matrix-snapshot.json`.

Isolation: `allowed_company_ids: [2]` on every call. Do not touch TNGo Media (1) or Shot Bonus (3).


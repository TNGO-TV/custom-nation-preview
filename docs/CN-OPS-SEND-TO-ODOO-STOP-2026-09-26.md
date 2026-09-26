# STOP — CN Ops Quotes: full QBO workflow → Send to Odoo (2026-09-26)

**Agent:** AmmoSync CoS Fresh (ZA only; Jonathan PC machineId never used)  
**Repo tree:** `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
**Branch:** `recover/launch-now-20260915-evening`  
**Commit (code):** `235a14938907d9409115e7b6c6d1a39cecabfbd9` — Replace Ops QBO quote workflow with Send to Odoo  
**Tip (docs STOP):** `f6855c32797df9fbaa826e8b9a00701726198d8b`  
**Worker:** `custom-nation`  
**Deploy Version ID:** `91806a23-07ef-4920-8dd1-d2cf5071833a`  
**Public origin:** https://customnation.co.za  

## Outcome
Finished the former QuickBooks Online **send quote / estimate** staff workflow as **Send to Odoo** (Custom Nation company **2** only). Not a label rename: Quotes primary action, persistence, auto-queue settings, and outbox processing all use Odoo Sales quotations. Coming Soon stayed **ON**. No public `*.odoo.com` links in UI copy/buttons.

## What changed (UI)
- **Ops → Quotes:** primary red button **Send to Odoo** (visible for `new` / `reviewing` / `quoted`).
- Success notice: `Sent to Odoo — quotation #N` (sale order id only; never an odoo.com URL).
- When `odoo_sale_order_id` is present: chip **Sent to Odoo** + disabled button `Sent to Odoo · #N` (no blind duplicates).
- **Mark quoted** / status select remain as secondary outline controls.
- Quotes notice copy points staff at Send to Odoo.
- **Settings → WHEN A QUOTE ARRIVES:** checkbox **Auto-queue Send to Odoo when a quote is marked quoted** (storage still writes legacy `autoQueueQuickBooks` + `autoQueueOdoo`).
- **Settings → ACCOUNTING:** titled **Odoo Sales**; no Connect QuickBooks / send-to-quickbooks / “use QuickBooks” staff copy.
- Invoice triggers note: books path for quotes is Send to Odoo (Sales quotation), not a QBO invoice queue.

## What changed (server)
- `server/quote-api.ts`
  - `QuoteRow.odoo_sale_order_id` persisted on successful `send-to-odoo`.
  - Duplicate guard returns existing id unless `force`.
  - Mark quoted with auto-queue on → queues `odoo.sale.quotation` outbox job.
  - `send-to-quickbooks` still **410**.
- `server/workspace-store.ts`
  - `save-automation` accepts `autoQueueOdoo` / `invoiceQueueOdoo` (aliases to legacy keys).
  - `process-outbox` runs queued `odoo.sale.quotation` via `createCnSalesQuotation` (company 2); blocks leftover `quickbooks.*` jobs with “Use Send to Odoo.”

## Smoke
- Homepage: `200`, title `Coming soon | Custom Nation`; Coming Soon ON (`COMING_SOON_ONLY = true`).
- Deployed ops bundle contains **Send to Odoo** / **Sent to Odoo** / **Auto-queue Send to Odoo**; no **Send to QuickBooks** / **Connect QuickBooks**.
- Domain constraint: customnation.co.za path routes only for staff UI.

## Success criteria
- [x] Staff open `/operations` → Quotes → one obvious **Send to Odoo** button  
- [x] Former QBO send path fully replaced (create Sales quotation, mark quoted, persist id)  
- [x] Auto-queue settings point at Odoo Send  
- [x] No dead QBO buttons / Connect copy in Ops UI  
- [x] Deployed; Coming Soon ON  
- [x] STOP receipt + docs mirror  

## Files
- `src/routes/operations.tsx`
- `server/quote-api.ts`
- `server/workspace-store.ts`

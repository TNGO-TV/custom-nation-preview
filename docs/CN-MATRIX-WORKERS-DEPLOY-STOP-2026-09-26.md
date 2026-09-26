# STOP — CN Matrix Workers + Odoo Sales quote automation (2026-09-26)

**Agent:** AmmoSync CoS Fresh (ZA only; Jonathan PC machineId never used)  
**Repo tree:** `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
**Branch:** `recover/launch-now-20260915-evening`  
**Commit:** `6501951b5a0fe162357d5a4fbb302467b30be1e1`  
**Message:** Add CN Product Matrix Worker bridge and Odoo Sales quotes  
**Worker:** `custom-nation`  
**Deploy Version ID:** `42436934-738d-4dfb-b9a5-4f5e1deeb558`  
**Public origin:** https://customnation.co.za  

## Outcome
Deployed private Product Matrix bridge on path-directory APIs and replaced the old QBO send-quote intent with **Odoo Sales quotation** automation for Custom Nation company **2** only. Coming Soon stayed ON. No public `*.odoo.com` / `*.workers.dev` / hash routes added.

## Audit (A)
- **HashRouter:** none in app source (only mentioned as ban in blueprint).
- **Public TanStack routes:** `/`, `/about`, `/account`, `/account/documents/$id`, `/brands`, `/brands/$slug`, `/calculator`, `/collection/$slug`, `/contact`, `/customise`, `/experience`, `/news`, `/news/$slug`, `/operations`, `/operations/sa-usa`, `/privacy`, `/specials`, `/specials/$slug`, `/usa`.
- **Public UI odoo/workers links:** scrubbed `americanrifle.odoo.com` source in `src/lib/build-options.json` → `https://customnation.co.za/brands/american-rifle-company`. Homepage smoke: no `odoo.com`, no `workers.dev`, title `Coming soon | Custom Nation`.

## Routes added (B)
| Path | Auth | Role |
|---|---|---|
| `GET /api/matrix/health` | public smoke | Bridge readiness; company id 2; never returns Odoo URLs |
| `GET /api/matrix/brands` | staff | `product.template` list company 2 |
| `POST /api/matrix/quote` | staff | Create `sale.order` company 2 from matrix/customer payload |
| `POST /api/quote` `action=send-to-odoo` | staff | Ops quote → Odoo Sales quotation (QBO replacement) |
| `POST /api/quote` `action=send-to-quickbooks` | staff | Still **410** (removed) |

Server modules: `server/odoo-cn.ts`, `server/matrix-api.ts`; wired in `server/middleware/custom-nation-access.ts`; anonymous health allowlisted in `scripts/staff-access.mjs`.

## How matrix / quote data is fetched
- Worker secret **`CN_ODOO_API_KEY`** set via `wrangler secret put` from VPS `/home/ammosync/.tngo-odoo/api-key` (value never printed/logged).
- Server-only JSON/2 calls with `allowed_company_ids: [2]` / `company_id: 2`. Host constant stays private; `scrubPublicPayload` strips any accidental odoo/workers URLs before JSON leaves the Worker.
- Product identity: match `product.product` / `product.template` under company 2 from quote line codes/names; if none seeded yet, still opens a draft `sale.order` with matrix selection in `note` for staff to finish.
- Ops UI: **Create Odoo Sales quotation** button on quote rows (`src/routes/operations.tsx`). Accounting panel notes Odoo Sales replaces QBO/Zoho.

## ZA sync bot (C)
- `scripts/cn-odoo-matrix-sync.py` — manual-run; company 2 only; writes `/home/ammosync/.tngo-odoo/catalog/cn-matrix-snapshot.json` (mode 600). First run: `templateCount: 0` (no CN products seeded yet — expected).

## Smoke (D)
- `https://customnation.co.za/` → **Coming Soon** ON (`COMING_SOON_ONLY = true` unchanged).
- `GET /api/matrix/health` → `ok:true`, `odooConfigured:true`, `companyOk:true`, `companyName:"Custom Nation"`, `companyId:2`, routes listed; **no odoo.com in body**.
- `GET /api/matrix/brands` anonymous → **401** (staff-only).
- ZA probe: created `sale.order` id 1 company 2 draft, then cancelled — isolation OK. TNGo (1) / Shot Bonus (3) not written by this path.

## Docs (E/F)
- Blueprint updated: path directory, no hash, no `*-odoo-*` public links; Product Matrix drives `/brands/$slug`; quote automation = Odoo Sales from matrix identity.
- This STOP mirrored under `docs/` and `/workspace/ammosync-checkpoints/new-chats/`.

## Secrets (names only)
- Added: `CN_ODOO_API_KEY`
- Remaining also: `AUTH_SECRET`, `CUSTOM_NATION_ADMIN_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

## Blockers / Jonathan
- **No deploy click needed.** Optional later: seed Configurable Product Matrix templates under company 2 so `productMatched` becomes true on quotes; staff can still open draft SOs today.
- Coming Soon flip remains CoS/Jonathan only (not done).

## Left untouched
- TNGo Media / Shot Bonus Odoo data
- `COMING_SOON_ONLY = true`
- Jonathan PC

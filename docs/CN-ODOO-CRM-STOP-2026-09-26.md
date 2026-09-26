# STOP — Custom Nation CRM helpers (company 2)

Coming Soon stays **ON** (`COMING_SOON_ONLY = true`). This change does not deploy. Ops CRM tab wiring is the next step.

Company isolation is **HARD**: every back-office call uses company id **2** (Custom Nation) and `allowed_company_ids: [2]`. Do not write TNGo Media (1) or Shot Bonus (3). Responses scrub back-office hosts. No public `*.odoo.com`, `*-odoo-*`, or `*.workers.dev` links.

## Flow

Site submit stays in Ops. A person verifies it. Staff **Send→Books** creates the partner and `sale.order`, then attaches CRM. The client accepts. Invoice runs only from the explicit accept route. Nothing here confirms a draft quotation, and nothing auto-skips Ops.

## `server/odoo-cn.ts`

| Function | Role |
|---|---|
| `ensureCnCrmOpportunityFromSaleOrder` | Reuse an open company-2 opportunity for the partner, or create one (`type=opportunity` when that field exists). Link `sale.order.opportunity_id` when the field exists. One follow-up activity; `activityId` is null if that step fails. |
| `createCnSalesQuotation` | Partner + `sale.order`, then the CRM helper. Also returns `opportunityId`, `opportunityCreated`, `activityId`. A CRM module failure does not drop the quotation. A company mismatch still throws. |
| `listCnCrmPartners` | Company 2 partners only. |
| `listCnCrmOpportunities` | Company 2 opportunities only. |
| `listCnCrmActivities` | Activities on company 2 CRM records only. |
| `ensureCnInvoiceAfterAccept` | Invoice only when the company-2 sales order is already `sale`, `done`, or `accepted`. Draft / sent throws `ORDER_NOT_ACCEPTED`. Does not call `action_confirm`. Posts a draft customer invoice. |

## Routes

Staff gate matches the other private `/api/*` routes. `GET /api/crm/health` is the public smoke check (same idea as a matrix health check).

| Path | Auth | Body / query |
|---|---|---|
| `GET /api/crm/health` | public | `{ ok, odooConfigured, companyId: 2, companyName, companyOk, comingSoon }` |
| `GET /api/crm/partners` | staff | `q`, `limit` |
| `GET /api/crm/opportunities` | staff | `stage`, `partnerId`, `limit` |
| `GET /api/crm/activities` | staff | `limit` |
| `POST /api/crm/invoice-after-accept` | staff | `{ saleOrderId, partnerId }` → `{ invoiceId, state, companyId: 2 }` |
| `POST /api/quote` action `send-to-odoo` | staff | Existing quote id. Response adds `opportunityId`, `opportunityCreated`, `activityId` (ids are numbers). |

`send-to-quickbooks` stays removed. The Ops “Send quotation” button is still the local status update. Wire Send→Books to `send-to-odoo`, then call `invoice-after-accept` only after the client has accepted and the sales order is already confirmed.

Secret name: `CN_ODOO_API_KEY`. Never log it.

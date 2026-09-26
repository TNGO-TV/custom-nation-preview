# STOP — Custom Nation CRM helpers (company 2)

Coming Soon stays **ON** (`COMING_SOON_ONLY = true`). This change does not deploy.

Company isolation is **HARD**: every back-office call uses company id **2** and `allowed_company_ids: [2]`. Do not write TNGo Media (1) or Shot Bonus (3). Responses scrub back-office hosts.

## Flow

1. Site submit stays in Ops.
2. Staff review.
3. Human gate.
4. Send→Books (`POST /api/quote` action `send-to-odoo`) creates the partner and `sale.order`, then `ensureCnCrmOpportunityFromSaleOrder`. Quote create does not confirm the order and does not invoice.
5. Client accepts.
6. Invoice only from `POST /api/crm/invoice-after-accept` with `accepted: true`. That call may confirm a draft or sent company-2 order, then create the customer invoice.

## Functions (`server/odoo-cn.ts`)

| Function | Returns |
|---|---|
| `ensureCnCrmOpportunityFromSaleOrder` | `{ opportunityId, created, activityId, opportunityLinked }` |
| `createCnSalesQuotation` | sale order ids plus `opportunityId`, `opportunityCreated`, `activityId`, `opportunityLinked` |
| `listCnCrmPartners(limit?)` | company 2 partners |
| `listCnCrmOpportunities(limit?)` | company 2 opportunities |
| `listCnCrmActivities(limit?)` | activities whose lead is company 2 |
| `ensureCnInvoiceAfterAccept({ saleOrderId, partnerId })` | `{ saleOrderId, invoiceId, invoiceIds, saleState, invoiceStates, created, companyId }` |

`opportunityLinked` is true only when `sale.order.opportunity_id` was written. `activityId` is null if the follow-up could not be created. Activity summary: `Follow up Custom Nation quote`.

## Routes (`server/crm-api.ts`, mounted from `server/middleware/custom-nation-access.ts`)

| Path | Auth |
|---|---|
| `GET /api/crm/health` | public smoke |
| `GET /api/crm/partners` | staff |
| `GET /api/crm/opportunities` | staff |
| `GET /api/crm/activities` | staff |
| `POST /api/crm/invoice-after-accept` | staff, body `{ accepted: true, saleOrderId, partnerId }` |

Missing `accepted: true` returns `400` `ACCEPT_SIGNAL_REQUIRED`.

Secret name: `CN_ODOO_API_KEY`. Never log it. Ops CRM tab and Worker deploy stay with Day.

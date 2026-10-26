import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Coming Soon is off (site live) and CRM stays on company 2", () => {
  const gate = read("src/lib/coming-soon-gate.ts");
  const odoo = read("server/odoo-cn.ts");
  const crm = read("server/crm-api.ts");
  const quote = read("server/quote-api.ts");
  const access = read("scripts/staff-access.mjs");

  assert.match(gate, /export const COMING_SOON_ONLY = false/);
  assert.match(odoo, /export const CN_COMPANY_ID = 2/);
  assert.match(odoo, /allowed_company_ids: \[CN_COMPANY_ID\]/);
  assert.match(odoo, /ensureCnCrmOpportunityFromSaleOrder/);
  assert.match(odoo, /ensureCnInvoiceAfterAccept/);
  assert.match(odoo, /listCnCrmPartners/);
  assert.match(odoo, /listCnCrmOpportunities/);
  assert.match(odoo, /listCnCrmActivities/);
  assert.match(odoo, /opportunityLinked/);
  assert.match(odoo, /Follow up Custom Nation quote/);
  const createFn = odoo.slice(
    odoo.indexOf("export async function createCnSalesQuotation"),
    odoo.indexOf("async function cnSaleOrderHasOpportunityField"),
  );
  assert.doesNotMatch(createFn, /action_confirm/);
  assert.match(odoo.slice(odoo.indexOf("export async function ensureCnInvoiceAfterAccept")), /action_confirm/);
  assert.doesNotMatch(odoo, /company_id:\s*1\b/);
  assert.doesNotMatch(odoo, /company_id:\s*3\b/);
  assert.doesNotMatch(odoo, /allowed_company_ids:\s*\[\s*1\s*\]/);
  assert.doesNotMatch(odoo, /allowed_company_ids:\s*\[\s*3\s*\]/);
  assert.doesNotMatch(crm, /https?:\/\/[^\s'"]*odoo\.com/i);
  assert.doesNotMatch(crm, /workers\.dev/i);
  assert.doesNotMatch(crm, /-odoo-/i);
  assert.match(crm, /\/api\/crm\/health/);
  assert.match(crm, /invoice-after-accept/);
  assert.match(crm, /ACCEPT_SIGNAL_REQUIRED/);
  assert.match(crm, /accepted !== true/);
  assert.match(quote, /send-to-odoo/);
  assert.match(quote, /opportunityId/);
  assert.match(quote, /opportunityCreated/);
  assert.match(quote, /activityId/);
  assert.match(quote, /opportunityLinked/);
  assert.doesNotMatch(quote, /odoo\.com/i);
  assert.doesNotMatch(quote, /workers\.dev/i);
  // CRM health discloses integration details, so it is no longer on the public allow-list.
  assert.doesNotMatch(access, /\/api\/crm\/health/);
});

test("accept → Books invoice is wired on quote accept paths only", () => {
  const quote = read("server/quote-api.ts");
  const access = read("server/middleware/custom-nation-access.ts");
  const store = read("server/workspace-store.ts");
  const gate = read("src/lib/coming-soon-gate.ts");

  assert.match(gate, /export const COMING_SOON_ONLY = false/);
  assert.match(quote, /ensureCnInvoiceAfterAccept/);
  assert.match(quote, /acceptQuoteWithBooksInvoice/);
  assert.match(quote, /SEND_TO_ODOO_REQUIRED/);
  assert.match(quote, /Send to Odoo first/);
  assert.match(quote, /action === "accept-quote"/);
  assert.match(quote, /accepted: outcome\.unchanged \? stored\.status === "accepted" : true/);
  assert.match(quote, /invoiceSkipZero/);
  assert.match(quote, /books_invoice_id/);
  assert.doesNotMatch(quote, /markSent:\s*true/);
  assert.doesNotMatch(quote, /action_quotation_sent/);
  assert.match(access, /accept-quote/);
  assert.match(access, /handleQuoteApi/);
  assert.match(store, /action === "accept-quote"/);
});

test("listCnCrmActivities is company-2-first (no mixed crm.lead.read)", () => {
  const odoo = read("server/odoo-cn.ts");
  const gate = read("src/lib/coming-soon-gate.ts");

  assert.match(gate, /export const COMING_SOON_ONLY = false/);
  assert.match(odoo, /export const CN_COMPANY_ID = 2/);

  const fn = odoo.slice(
    odoo.indexOf("export async function listCnCrmActivities"),
    odoo.indexOf("export async function ensureCnInvoiceAfterAccept"),
  );
  // company-2-first: crm.lead search_read by company_id before mail.activity
  assert.match(fn, /crm\.lead/);
  assert.match(fn, /search_read/);
  assert.match(fn, /\[\["company_id", "=", CN_COMPANY_ID\]\]/);
  assert.match(fn, /limit: 500/);
  assert.match(fn, /if \(!leadIds\.length\) return \[\]/);
  // mail.activity scoped to those lead ids (no company_id on mail.activity)
  assert.match(fn, /mail\.activity/);
  assert.match(fn, /\["res_model", "=", "crm\.lead"\]/);
  assert.match(fn, /\["res_id", "in", leadIds\]/);
  assert.match(fn, /companyId: CN_COMPANY_ID/);
  // must NOT use mixed-id crm.lead.read filter path or mail.activity company domain
  assert.doesNotMatch(fn, /"crm\.lead", "read"/);
  assert.doesNotMatch(fn, /cnModelHasCompany\("mail\.activity"\)/);
  assert.doesNotMatch(fn, /company_id.*mail\.activity|mail\.activity.*company_id/);
});

test("cnOdooCall retries 429/503 and activities soft-degrades ODOO_HTTP_403", () => {
  const odoo = read("server/odoo-cn.ts");
  const crm = read("server/crm-api.ts");
  const gate = read("src/lib/coming-soon-gate.ts");

  assert.match(gate, /export const COMING_SOON_ONLY = false/);
  assert.match(odoo, /allowed_company_ids: \[CN_COMPANY_ID\]/);
  // 429 retry path markers in cnOdooCall
  assert.match(odoo, /odooRetryDelayMs/);
  assert.match(odoo, /Retry-After/);
  assert.match(odoo, /response\.status === 429/);
  assert.match(odoo, /response\.status === 503/);
  assert.match(odoo, /maxRetries = 2/);
  assert.match(odoo, /attempt === 0 \? 400 : 1200/);
  assert.match(odoo, /ODOO_HTTP_\$\{response\.status\}/);
  // Do not retry auth/client errors
  assert.match(odoo, /do not retry 401\/403\/400/);
  // activities ODOO_HTTP_403 → ACTIVITIES_ACL degraded empty
  assert.match(crm, /\/api\/crm\/activities/);
  assert.match(crm, /ODOO_HTTP_403/);
  assert.match(crm, /ACTIVITIES_ACL/);
  assert.match(crm, /degraded: true/);
  assert.match(crm, /activities: \[\]/);
  assert.match(crm, /count: 0/);
  // partners / opportunities stay fail-loud (no ACTIVITIES_ACL there)
  const partnersBlock = crm.slice(
    crm.indexOf('if (path === "/api/crm/partners")'),
    crm.indexOf('if (path === "/api/crm/opportunities")'),
  );
  const oppsBlock = crm.slice(
    crm.indexOf('if (path === "/api/crm/opportunities")'),
    crm.indexOf('if (path === "/api/crm/activities")'),
  );
  assert.doesNotMatch(partnersBlock, /ACTIVITIES_ACL/);
  assert.doesNotMatch(oppsBlock, /ACTIVITIES_ACL/);
  assert.doesNotMatch(partnersBlock, /degraded: true/);
  assert.doesNotMatch(oppsBlock, /degraded: true/);
});

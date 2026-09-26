import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Coming Soon stays on and CRM stays on company 2", () => {
  const gate = read("src/lib/coming-soon-gate.ts");
  const odoo = read("server/odoo-cn.ts");
  const crm = read("server/crm-api.ts");
  const quote = read("server/quote-api.ts");
  const access = read("scripts/staff-access.mjs");

  assert.match(gate, /export const COMING_SOON_ONLY = true/);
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
  assert.match(access, /\/api\/crm\/health/);
});

test("accept → Books invoice is wired on quote accept paths only", () => {
  const quote = read("server/quote-api.ts");
  const access = read("server/middleware/custom-nation-access.ts");
  const store = read("server/workspace-store.ts");
  const gate = read("src/lib/coming-soon-gate.ts");

  assert.match(gate, /export const COMING_SOON_ONLY = true/);
  assert.match(quote, /ensureCnInvoiceAfterAccept/);
  assert.match(quote, /acceptQuoteWithBooksInvoice/);
  assert.match(quote, /SEND_TO_ODOO_REQUIRED/);
  assert.match(quote, /Send to Odoo first/);
  assert.match(quote, /action === "accept-quote"/);
  assert.match(quote, /accepted: true/);
  assert.match(quote, /invoiceSkipZero/);
  assert.match(quote, /books_invoice_id/);
  assert.doesNotMatch(quote, /markSent:\s*true/);
  assert.doesNotMatch(quote, /action_quotation_sent/);
  assert.match(access, /accept-quote/);
  assert.match(access, /handleQuoteApi/);
  assert.match(store, /action === "accept-quote"/);
});

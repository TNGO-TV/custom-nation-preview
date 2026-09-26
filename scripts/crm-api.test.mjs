import test from "node:test";
import assert from "node:assert/strict";
import { crmApiResult } from "./crm-api.mjs";

const staff = { email: "editor@example.com" };

test("anonymous CRM paths stay closed", () => {
  for (const path of ["/api/crm/health", "/api/crm/partners", "/api/crm/opportunities", "/api/crm/activities"]) {
    assert.equal(crmApiResult(path, "GET", null).status, 401, path);
  }
});

test("staff CRM stubs match the company 2 contract and publish no host", () => {
  const health = crmApiResult("/api/crm/health", "GET", staff);
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, {
    ok: true,
    odooConfigured: false,
    companyId: 2,
    companyName: "Custom Nation",
    companyOk: false,
  });
  assert.deepEqual(crmApiResult("/api/crm/partners?q=&limit=50", "GET", staff).body, { partners: [] });
  assert.deepEqual(crmApiResult("/api/crm/opportunities?stage=&partnerId=&limit=50", "GET", staff).body, { opportunities: [] });
  assert.deepEqual(crmApiResult("/api/crm/activities?limit=50", "GET", staff).body, { activities: [] });
  const packed = JSON.stringify([health.body]);
  assert.doesNotMatch(packed, /odoo\.com|workers\.dev/i);
  assert.equal(crmApiResult("/api/crm/partners", "POST", staff).status, 405);
  const invoice = crmApiResult("/api/crm/invoice-after-accept", "POST", staff);
  assert.equal(invoice.status, 200);
  assert.deepEqual(invoice.body, { ok: false, companyId: 2, invoice: null });
  assert.equal(crmApiResult("/api/crm/invoice-after-accept", "GET", staff).status, 405);
  assert.doesNotMatch(JSON.stringify(invoice.body), /odoo\.com|workers\.dev/i);
  assert.equal(crmApiResult("/api/crm/clients", "GET", staff).status, 404);
  assert.equal(crmApiResult("/api/quote", "GET", staff), null);
});

import test from "node:test";
import assert from "node:assert/strict";
import { crmApiResult } from "./crm-api.mjs";

const staff = { email: "editor@example.com" };

test("anonymous CRM paths stay closed", () => {
  for (const path of ["/api/crm", "/api/crm/clients", "/api/crm/pipeline", "/api/crm/opportunities", "/api/crm/activities"]) {
    assert.equal(crmApiResult(path, "GET", null).status, 401, path);
  }
});

test("staff CRM directory returns empty company 2 lists and no public host", () => {
  const directory = crmApiResult("/api/crm", "GET", staff);
  assert.equal(directory.status, 200);
  assert.deepEqual(directory.body.paths, [
    "/api/crm/clients",
    "/api/crm/pipeline",
    "/api/crm/opportunities",
    "/api/crm/activities",
  ]);
  for (const path of directory.body.paths) {
    const result = crmApiResult(path, "GET", staff);
    assert.equal(result.status, 200, path);
    assert.equal(result.body.companyId, 2);
    const key = path.split("/").pop();
    assert.deepEqual(result.body[key], []);
    assert.doesNotMatch(JSON.stringify(result.body), /odoo\.com|workers\.dev/i);
  }
  assert.equal(crmApiResult("/api/crm/clients", "POST", staff).status, 405);
  assert.equal(crmApiResult("/api/crm/unknown", "GET", staff).status, 404);
  assert.equal(crmApiResult("/api/quote", "GET", staff), null);
});

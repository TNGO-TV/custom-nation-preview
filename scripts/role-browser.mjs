import assert from "node:assert/strict";
import { chromium } from "playwright";
import { seal, staffUser } from "./staff-access.mjs";

const origin = process.env.STORE_E2E_ORIGIN;
assert.equal(origin, "http://127.0.0.1:8080");
const secret = process.env.STORE_E2E_SECRET;
const email = process.env.STORE_E2E_STAFF;
const token = seal({ sub: "fixture", email, name: "Fixture", exp: Math.floor(Date.now() / 1000) + 600 }, "staff", secret);
const request = new Request(origin + "/api/operations/settings", { headers: { cookie: "cn_staff_session=" + token } });
const auth = { AUTH_SECRET: secret, CUSTOM_NATION_PUBLIC_ORIGIN: origin, CUSTOM_NATION_ADMIN_EMAILS: email };
assert.equal(staffUser(request, auth).email, email);
assert.equal(staffUser(request, { ...auth, CUSTOM_NATION_ADMIN_EMAILS: "another@example.invalid" }), null);

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addCookies([{ name: "cn_staff_session", value: token, url: origin }]);
  const page = await context.newPage();
  let staffEmails = [email, "owner@example.invalid", "editor@example.invalid", "sales@example.invalid"];
  const staffRoles = { [staffEmails[1]]: "Owner", [staffEmails[2]]: "Editor", [staffEmails[3]]: "Sales" };
  const writes = [];
  await page.route(origin + "/api/operations/**", route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith("/health-check")) return route.fulfill({ json: { checks: [] } });
    if (req.method() !== "GET") { writes.push(path); return route.abort(); }
    if (path.endsWith("/settings")) return route.fulfill({ json: { settings: { staffRoles }, staffEmails } });
    if (path.endsWith("/audit")) return route.fulfill({ json: { entries: [] } });
    return route.continue();
  });
  async function open() {
    await page.goto(origin + "/operations", { waitUntil: "networkidle" });
    await page.locator("aside[aria-label='Operations navigation']").getByRole("button", { name: "Settings", exact: true }).click();
    const panel = page.locator("section.ops-panel").filter({ hasText: "CUSTOM_NATION_ADMIN_EMAILS" });
    await panel.waitFor();
    return panel;
  }
  const panel = await open();
  assert.deepEqual(await panel.locator("select").evaluateAll(elements => elements.map(el => el.value)), ["", "Owner", "Editor", "Sales"]);
  assert.match(await panel.innerText(), /informational only/i);
  staffEmails = [];
  const empty = await open();
  assert.equal(await empty.locator("select").count(), 0);
  assert.match(await empty.innerText(), /no staff list/i);
  assert.deepEqual(writes, []);
  console.log("PASS isolated role labels, missing list and allowlist revocation");
} finally {
  await browser.close();
}

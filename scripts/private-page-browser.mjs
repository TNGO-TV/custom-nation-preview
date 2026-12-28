import assert from "node:assert/strict";
import { chromium } from "playwright";
import { seal } from "./staff-access.mjs";

const origin = process.env.STORE_E2E_ORIGIN;
assert.equal(origin, "http://127.0.0.1:8080");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: "block" });
  const email = process.env.STORE_E2E_STAFF;
  const token = seal({ sub: "test", email, name: "Editor", exp: Math.floor(Date.now() / 1000) + 600 }, "staff", process.env.STORE_E2E_SECRET);
  await context.addCookies([{ name: "cn_staff_session", value: token, url: origin }]);
  const external = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) {
      if (url.pathname === "/api/auth/me") return route.fulfill({ json: { user: { verified: true, name: "Fixture", email: "reader@example.invalid" } } });
      if (url.pathname === "/api/client/portal") return route.fulfill({ status: 503, json: { error: "Private fixture" } });
      return route.continue();
    }
    external.push(url.pathname);
    if (url.pathname.endsWith("/widget.js")) {
      return route.fulfill({ contentType: "application/javascript", body: "window.fixtureWidgetLoaded = true;" });
    }
    return route.abort();
  });
  const page = await context.newPage();
  for (const path of ["/operations", "/account"]) {
    external.length = 0;
    await page.goto(origin + path, { waitUntil: "networkidle" });
    assert.equal(new URL(page.url()).pathname, path);
    assert.deepEqual(external, []);
    assert.equal(await page.locator("script[data-bot-key]").count(), 0);
  }
  await page.goto(origin + "/privacy", { waitUntil: "networkidle" });
  assert.equal(await page.evaluate(() => window.fixtureWidgetLoaded), true);
  external.length = 0;
  await page.locator('a[href="/account"]:visible').first().click();
  await page.waitForURL(origin + "/account");
  await page.getByText("Private fixture", { exact: false }).first().waitFor();
  assert.equal(await page.evaluate(() => window.fixtureWidgetLoaded), undefined);
  assert.equal(await page.locator("script[data-bot-key]").count(), 0);
  assert.deepEqual(external, []);
  console.log("PASS isolated cold staff and account pages and public-to-account navigation");
} finally {
  await browser.close();
}

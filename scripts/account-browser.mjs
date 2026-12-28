import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  let signedIn = true;
  let attempts = 0;
  let loads = 0;
  const user = { name: "Reader", email: "reader@example.invalid", verified: true };
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: signedIn ? user : null } }));
  await page.route("**/api/client/portal", route => route.fulfill({ status: 503, json: { error: "Unavailable" } }));
  await page.route("**/api/auth/sign-out", route => {
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 503, json: { error: "Unavailable" } });
    if (attempts === 2) return route.abort();
    if (attempts === 3) return route.fulfill({ json: {} });
    signedIn = false;
    return route.fulfill({ json: { ok: true } });
  });
  page.on("load", () => loads++);
  await page.goto("http://127.0.0.1:8080/account", { waitUntil: "networkidle" });
  const button = page.locator("main .portal-topbar .portal-signout");
  console.log("Account route", new URL(page.url()).pathname, await page.locator("main h1").allTextContents());
  for (let attempt = 1; attempt <= 3; attempt++) {
    await page.locator("main [role=alert]").filter({ hasText: "Unavailable" }).waitFor();
    await button.click();
    await page.getByText(/you may still be signed in/i).first().waitFor();
    assert.equal(attempts, attempt);
    assert.equal(loads, 1);
    if (attempt < 3) await page.locator("main").getByRole("button", { name: /try again/i }).click();
  }
  await Promise.all([page.waitForEvent("load"), button.click()]);
  assert.equal(attempts, 4);
  assert.equal(loads, 2);
  console.log("PASS isolated account sign-out outage, malformed acknowledgement and retry");

  // Isolated account boundary. No form input or real auth requests.
  const isolated = await browser.newPage({ serviceWorkers: "block" });
  const origin = "http://127.0.0.1:8080";
  const writes = [];
  const reader = { ...user, id: "a" };
  await isolated.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (req.method() !== "GET") {
      writes.push(url.pathname);
      return route.abort();
    }
    if (url.pathname === "/api/auth/me") return route.fulfill({ json: { user: reader } });
    if (url.pathname === "/api/client/portal") return route.fulfill({ status: 503, json: { error: "First panel fixture" } });
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
    return route.continue();
  });
  await isolated.goto(origin + "/account", { waitUntil: "networkidle" });
  await isolated.getByText("First panel fixture", { exact: false }).first().waitFor();
  const observed = await isolated.evaluate(async reader => {
    const original = window.fetch;
    const change = () => window.dispatchEvent(new Event("cn-auth-changed"));
    const rendered = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const panel = () => document.querySelector("main").innerText;
    let next = { ...reader, id: "b", email: "other@example.invalid" };
    let slow = false;
    const replies = [];
    window.fetch = async (input, init) => {
      const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
      if (path === "/api/auth/me") {
        const response = Response.json({ user: next });
        if (slow) return new Promise(resolve => replies.push(() => resolve(response)));
        return response;
      }
      if (path === "/api/client/portal") return Response.json({ error: "Second panel fixture" }, { status: 503 });
      return original(input, init);
    };
    try {
      change();
      await rendered();
      await rendered();
      const switched = panel();
      slow = true;
      change();
      next = null;
      slow = false;
      change();
      await rendered();
      const removed = panel();
      for (const reply of replies) reply();
      await rendered();
      await rendered();
      return { switched, removed, settled: panel(), count: replies.length };
    } finally { window.fetch = original; }
  }, reader);
  assert.ok(observed.count > 0);
  assert.doesNotMatch(observed.removed, /panel fixture/i);
  assert.doesNotMatch(observed.settled, /panel fixture/i, "a late session read must not reopen the portal");
  assert.doesNotMatch(observed.switched, /First panel fixture/i);
  assert.match(observed.switched, /Second panel fixture/i);
  assert.deepEqual(writes, []);
  console.log("PASS isolated account identity switch and delayed session response");
} finally {
  await browser.close();
}

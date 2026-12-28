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
} finally {
  await browser.close();
}

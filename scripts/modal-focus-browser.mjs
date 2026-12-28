import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.STORE_E2E_ORIGIN;
assert.equal(origin, "http://127.0.0.1:8080");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const width of [1280, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 780 }, reducedMotion: "reduce", serviceWorkers: "block" });
    const submissions = [];
    await page.route("**/*", route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (request.method() !== "GET") {
        submissions.push(url.pathname);
        return route.abort();
      }
      if (url.pathname === "/api/auth/me") return route.fulfill({ json: { user: null } });
      if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
      return route.continue();
    });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    // A neutral keyboard opener exercises the root modal without a service action.
    await page.evaluate(() => {
      const button = document.createElement("button");
      button.textContent = "Fixture opener";
      button.id = "fixture-opener";
      button.onclick = () => window.dispatchEvent(new Event("cn-open-sign-in"));
      document.body.append(button);
      button.focus();
    });
    const dialog = page.getByRole("dialog", { name: "Sign in to Custom Nation" });
    for (const exit of ["Escape", "Close"]) {
      await page.keyboard.press("Enter");
      await dialog.waitFor({ timeout: 5000 });
      const close = dialog.getByRole("button", { name: "Close", exact: true });
      await close.focus();
      await page.keyboard.press("Shift+Tab");
      assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true, "reverse Tab remains inside");
      await page.keyboard.press("Tab");
      assert.equal(await close.evaluate(el => el === document.activeElement), true, "forward Tab wraps to close");
      assert.equal(await page.getByRole("button", { name: "Fixture opener" }).count(), 0);
      assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 2), true);
      await page.keyboard.press(exit === "Escape" ? "Escape" : "Enter");
      await dialog.waitFor({ state: "hidden", timeout: 5000 });
      await page.waitForFunction(() => document.activeElement?.id === "fixture-opener", null, { timeout: 3000 });
    }
    assert.deepEqual(submissions, []);
    await page.close();
  }
  console.log("PASS isolated modal focus containment, background isolation and return at 1280 and 320 pixels");
} finally { await browser.close(); }

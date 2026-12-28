import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  const calls = [];
  const email = "reader@example.invalid";
  await page.route("**/api/newsletter", async route => {
    const request = route.request();
    calls.push([request.method(), request.postDataJSON().email]);
    if (calls.length === 1) return route.fulfill({ status: 503, json: { error: "Held" } });
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("http://127.0.0.1:8080/", { waitUntil: "networkidle" });
  const form = page.locator("form.newsletter-signup:visible").first();
  await form.locator('input[type="email"]').fill(email);
  await form.getByRole("button").click();
  await form.getByRole("alert").waitFor();
  assert.equal(await form.locator(".notice.success").count(), 0);
  await form.getByRole("button").click();
  const notice = await form.locator(".notice.success").innerText();
  assert.equal(notice, "Thanks. Your request was received.");
  assert.equal(await form.getByRole("status").count(), 1);
  assert.equal(await form.getByRole("status").innerText(), notice);
  assert.deepEqual(calls, [["POST", email], ["POST", email]]);
  assert.ok(!decodeURIComponent(page.url()).includes(email));
  console.log("PASS isolated newsletter error and receipt through the homepage");
} finally {
  await browser.close();
}

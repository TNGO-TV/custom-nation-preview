import assert from "node:assert/strict";
import { chromium } from "playwright";
import { seal } from "./staff-access.mjs";

const origin = process.env.STORE_E2E_ORIGIN;
assert.equal(origin, "http://127.0.0.1:8080");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const token = seal({ sub: "fixture", email: process.env.STORE_E2E_STAFF, name: "Editor", exp: Math.floor(Date.now() / 1000) + 600 }, "staff", process.env.STORE_E2E_SECRET);
  await context.addCookies([{ name: "cn_staff_session", value: token, url: origin }]);
  const page = await context.newPage();
  const calls = [];
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/cms/v2/list") return route.fulfill({ json: { documents: [] } });
    if (url.pathname !== "/api/media") return route.continue();
    if (req.method() === "GET") return route.fulfill({ json: { items: [] } });
    calls.push({ url, headers: req.headers() });
    return route.fulfill({ status: 201, json: { url: "/images/uploads/local-fixture.png" } });
  });
  await page.goto(origin + "/operations", { waitUntil: "networkidle" });
  await page.locator("aside[aria-label='Operations navigation']").getByRole("button", { name: "Website", exact: true }).click();
  await page.getByRole("tab", { name: "Media", exact: true }).click();
  const name = "Café fixture.png";
  const png = await page.evaluate(async name => {
    const { uploadPhoto } = await import("/src/components/photo-upload.tsx");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 8;
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    const live = new Set();
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = value => { const url = create(value); live.add(url); return url; };
    URL.revokeObjectURL = url => { live.delete(url); revoke(url); };
    try {
      await uploadPhoto(new File([blob], name, { type: "image/png" }));
      const rejected = await uploadPhoto(new File(["bad"], name, { type: "image/png" })).then(() => false, () => true);
      return { bytes: [...new Uint8Array(await blob.arrayBuffer())], remaining: live.size, rejected };
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = revoke;
    }
  }, name);
  const uploaded = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/media");
  await page.getByLabel(/Upload from device/).setInputFiles({ name, mimeType: "image/png", buffer: Buffer.from(png.bytes) });
  await uploaded;
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.url.searchParams.has("name"), false);
    assert.equal(decodeURIComponent(call.headers["x-upload-name"]), name);
  }
  assert.equal(png.rejected, true);
  assert.equal(png.remaining, 0);
  console.log("PASS isolated staff media input and object URL cleanup");
} finally { await browser.close(); }

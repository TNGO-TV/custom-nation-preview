import { chromium } from "playwright";
const browser = await chromium.launch({ headless: true });
const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const pages = [
  ["about", "/about", 2385],
  ["contact", "/contact", 2417],
  ["sa-usa", "/usa", 4883],
  ["homepage", "/", 10381],
  ["ibi-quote-builder", "/brands/international-barrels/quote", 4661],
  ["go-custom-barreled-actions", "/go-custom/barreled-actions", 7220],
  ["go-custom-actions", "/go-custom/actions", 8124],
  ["go-custom-barrels", "/go-custom/barrels", 6117],
  ["hardy", "/brands/hardy", 12661],
];
for (const [id, path, figmaH] of pages) {
  await p.goto("http://127.0.0.1:8080" + path, { waitUntil: "networkidle", timeout: 120000 });
  await p.waitForTimeout(200);
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  const pct = ((h - figmaH) / figmaH) * 100;
  console.log(id.padEnd(30), h, "vs", figmaH, (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%", Math.abs(pct) <= 2 ? "PASS" : "fail");
}
await browser.close();

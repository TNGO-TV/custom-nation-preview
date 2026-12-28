import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.STORE_E2E_ORIGIN;
assert.equal(origin, "http://127.0.0.1:8080");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  const markdown = [
    "## Fixture privacy notice",
    "**Retain formatting** and [policy](/privacy) and [help](https://example.invalid/help).",
    "| Item | Detail |", "| --- | --- |", "| Test | Local |",
    "",
    "[Unsupported](ftp://example.invalid/file) and [relative host](//example.invalid/other)",
    "",
    "![Decorative image](/fixture-image.png)",
    "",
    "<aside>Unsupported embedded block</aside>",
    "",
    "Ordinary <span>inline</span> text.",
  ].join("\n\n").replaceAll("|\n\n|", "|\n|");
  let imageRequests = 0;
  await page.route(origin + "/fixture-image.png", route => { imageRequests++; return route.abort(); });
  await page.route(origin + "/api/public/content*", route => route.fulfill({ json: { cmsPages: { privacy: { markdown } } } }));
  await page.goto(origin + "/privacy", { waitUntil: "networkidle" });
  const article = page.locator("article.legal-doc");
  await article.getByRole("heading", { name: "Fixture privacy notice" }).waitFor();
  assert.equal(await article.locator("strong").innerText(), "Retain formatting");
  assert.equal(await article.locator(".legal-table td").count(), 2);
  assert.deepEqual(await article.locator("a").evaluateAll(nodes => nodes.map(a => a.getAttribute("href"))), ["/privacy", "https://example.invalid/help"]);
  assert.equal(await article.locator("aside, span, img").count(), 0);
  assert.equal(imageRequests, 0);
  assert.match(await article.innerText(), /Ordinary inline text/);
  assert.match(await article.innerText(), /Unsupported and relative host/);
  console.log("PASS isolated privacy notice formatting, link policy and embedded content");
} finally {
  await browser.close();
}

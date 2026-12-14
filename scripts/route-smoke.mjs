#!/usr/bin/env node
/**
 * Post-deploy smoke test: load key public pages in a real browser and fail if
 * any page throws a JavaScript error or shows the error boundary
 * ("Something went wrong"). Catches crashes like a missing import, which a
 * plain HTTP 200 check cannot see.
 *
 *   node scripts/route-smoke.mjs https://customnation.co.za
 * Prints GitHub annotations; exits 1 on any failure.
 */
import { chromium } from "playwright";

const BASE = (process.argv[2] || "https://customnation.co.za").replace(/\/$/, "");
const ROUTES = [
  "/",
  "/brands",
  "/brands/mdt",
  "/brands/american-rifle-company",
  "/customise",
  "/specials",
  "/account",
];
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 375, height: 812 },
];

const browser = await chromium.launch();
const failures = [];

// A new Worker version takes a few seconds to reach every edge location, and the first page
// right after a deploy has shown the error boundary while the next loads were fine (14 Dec 2026,
// deploys of 68e0a05 and 596e0c1). Load the home page once and wait before the real checks; every
// page below is still checked on both screen sizes.
{
  const warm = await browser.newPage();
  try {
    await warm.goto(BASE + "/", { waitUntil: "networkidle", timeout: 45000 });
    if (/something went wrong/i.test(await warm.locator("body").innerText()))
      console.log("::warning title=Warm-up::the first load after the deploy showed the error page");
  } catch (err) {
    console.log(`::warning title=Warm-up::${err.message.split("\n")[0]}`);
  }
  await warm.close();
  await new Promise((resolve) => setTimeout(resolve, 15000));
}

for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  for (const route of ROUTES) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const label = `${route} (${vp.name})`;
    try {
      const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForTimeout(1500);
      const status = res?.status() ?? 0;
      const text = (await page.locator("body").innerText()).slice(0, 4000);
      if (status >= 400) errors.push(`HTTP ${status}`);
      if (/something went wrong/i.test(text)) errors.push("error page shown");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 2) console.log(`::warning title=Horizontal scroll ${label}::page is ${overflow}px wider than the screen`);
    } catch (err) {
      errors.push(err.message.split("\n")[0]);
    }
    if (errors.length) {
      failures.push(label);
      console.log(`::error title=Smoke failed ${label}::${[...new Set(errors)].join(" | ").slice(0, 900)}`);
    } else {
      console.log(`ok  ${label}`);
    }
    await page.close();
  }
  await context.close();
}

await browser.close();
if (failures.length) {
  console.error(`${failures.length} page check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("::notice title=Smoke test passed::All key pages load without errors on desktop and mobile.");

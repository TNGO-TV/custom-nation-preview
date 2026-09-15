import { chromium } from "playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const origin = process.env.TASK2_PREVIEW_URL || "http://127.0.0.1:8082";
assert(
  ["127.0.0.1", "localhost"].includes(new URL(origin).hostname),
  "Use a strictly local preview",
);
const out = "docs/handoffs/task-2-evidence";
await mkdir(out, { recursive: true });
const catalogue = JSON.parse(
  await readFile("src/lib/catalogue-data.json", "utf8"),
);
const exclusive = catalogue.brands
  .filter((b) => b.relationship === "exclusive")
  .sort((a, b) => a.sortOrder - b.sortOrder);
const associated = catalogue.brands
  .filter((b) => b.relationship === "associated")
  .sort((a, b) => a.sortOrder - b.sortOrder);
assert.equal(exclusive.length, 7);
assert.equal(associated.length, 9);
const paths = [
  "/",
  "/brands",
  ...exclusive.map((b) => `/brands/${b.slug}`),
  "/brands/associated",
  "/about",
  "/contact",
  "/usa",
];
const browser = await chromium.launch({ headless: true });
const results = [];
const assets = new Set();
const links = new Set();
try {
  const page = await browser.newPage();
  const selection = process.env.TASK2_PATHS?.split(",") || paths;
  assert(selection.every((path) => paths.includes(path)));
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of selection) {
      const errors = [];
      const onError = (e) => errors.push(String(e));
      page.on("pageerror", onError);
      const response = await page.goto(origin + path, {
        waitUntil: "networkidle",
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (const img of document.images) {
          img.loading = "eager";
        }
        await Promise.all(
          [...document.images].map((img) => img.decode().catch(() => {})),
        );
      });
      const audit = await page.evaluate(() => ({
        title: document.querySelector("h1")?.textContent,
        width: document.documentElement.scrollWidth,
        brokenImages: [...document.images]
          .filter((i) => !i.complete || i.naturalWidth === 0)
          .map((i) => i.src),
        images: [...document.images].map((i) => ({
          src: i.getAttribute("src"),
          width: i.naturalWidth,
          height: i.naturalHeight,
          alt: i.alt,
        })),
        links: [...document.querySelectorAll("a[href]")].map((a) =>
          a.getAttribute("href"),
        ),
        missingAnchors: [...document.querySelectorAll('a[href^="#"]')]
          .map((a) => a.getAttribute("href").slice(1))
          .filter((id) => id && !document.getElementById(id)),
        placeholders:
          /Hero photograph|Photograph [1-5]|Add .*Website content|PAGE TITLE\.|SECTION TITLE\./.test(
            document.body.innerText,
          ),
      }));
      if (path === "/")
        assert.deepEqual(
          await page
            .locator(".home-brand-links a")
            .evaluateAll((a) => a.map((x) => x.getAttribute("href"))),
          exclusive.map((b) => `/brands/${b.slug}`),
        );
      if (path === "/brands/associated")
        for (const b of associated)
          assert.equal(await page.locator(`#${b.slug}`).count(), 1);
      for (const a of audit.images) assets.add(a.src);
      for (const l of audit.links)
        if (l?.startsWith("/") && !l.startsWith("//")) links.add(l);
      const name = path === "/" ? "home" : path.slice(1).replaceAll("/", "-");
      await page.screenshot({
        path: `${out}/${name}-${width}.png`,
        fullPage: true,
      });
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: `${out}/${name}-viewport-${width}.png` });
        if (path.startsWith("/brands/") && path !== "/brands/associated")
          await page
            .locator("#brand-gallery")
            .screenshot({ path: `${out}/${name}-gallery-${width}.png` });
      }
      const result = {
        path,
        viewport: width,
        status: response.status(),
        ...audit,
        errors,
      };
      results.push(result);
      page.off("pageerror", onError);
      console.log(
        JSON.stringify({
          path,
          width,
          status: response.status(),
          overflow: audit.width - width,
          broken: audit.brokenImages.length,
          errors: errors.length,
        }),
      );
    }
  }
  // Keyboard dialog interaction and return focus, including wrapping in both directions.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin, { waitUntil: "networkidle" });
  const trigger = page.getByRole("button", { name: "Open navigation" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert(await dialog.evaluate((el) => el.contains(document.activeElement)));
  const first = dialog.getByRole("button", { name: "Close navigation" });
  await first.focus();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await page.locator(":focus").textContent(), "Client portal");
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator(":focus").getAttribute("aria-label"),
    "Close navigation",
  );
  await page.screenshot({ path: `${out}/navigation-390.png` });
  await page.keyboard.press("Escape");
  assert.equal(await dialog.count(), 0);
  assert.equal(
    await page.locator(":focus").getAttribute("aria-label"),
    "Open navigation",
  );
  await trigger.click();
  await dialog.getByRole("link", { name: "Our World" }).click();
  await page.waitForURL("**/about");
  assert.equal(await dialog.count(), 0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(origin, { waitUntil: "networkidle" });
  const connect = page.getByRole("button", { name: "Connect", exact: true });
  await connect.focus();
  await page.keyboard.press("Enter");
  assert.equal(await connect.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").textContent(), "Our World");
  await page.keyboard.press("Escape");
  assert.equal(await connect.getAttribute("aria-expanded"), "false");
  await page.goto(origin + "/brands/hardy", { waitUntil: "networkidle" });
  assert.equal(await page.locator("#brand-library iframe").count(), 0);
  await page
    .getByRole("button", { name: "Load film: Why Hardy Rifle", exact: true })
    .click();
  assert.equal(
    await page.locator("#brand-library iframe").first().getAttribute("src"),
    "https://www.youtube-nocookie.com/embed/JatbLcw97Ac",
  );
  const linkChecks = [];
  for (const href of links) {
    const url = new URL(href, origin);
    if (
      url.pathname.startsWith("/account") ||
      url.pathname.startsWith("/operations") ||
      url.pathname === "/customise"
    )
      continue;
    const response = await page.request.get(url.href);
    const status = response.status();
    let anchorExists = true;
    if (url.hash) {
      await page.goto(url.href, { waitUntil: "networkidle" });
      anchorExists =
        (await page.locator(`[id="${url.hash.slice(1)}"]`).count()) > 0;
    }
    linkChecks.push({ href, status, anchorExists });
  }
  const assetChecks = [];
  for (const path of assets) {
    const response = await page.request.get(new URL(path, origin).href);
    assetChecks.push({
      path,
      status: response.status(),
      bytes: (await response.body()).length,
    });
  }
  await writeFile(
    `${out}/${process.env.TASK2_PATHS ? "audit-media" : "audit"}.json`,
    JSON.stringify(
      { origin, results, linkChecks, assetChecks, keyboard: "passed" },
      null,
      2,
    ) + "\n",
  );
  assert(
    results.every(
      (r) =>
        r.status === 200 &&
        r.width <= r.viewport &&
        !r.brokenImages.length &&
        !r.errors.length &&
        !r.placeholders &&
        !r.missingAnchors.length,
    ),
  );
  assert(linkChecks.every((r) => r.status === 200 && r.anchorExists));
  assert(assetChecks.every((r) => r.status === 200));
} finally {
  await browser.close();
}

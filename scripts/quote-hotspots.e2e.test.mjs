import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { stripVTControlCharacters } from "node:util";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { seal } from "./staff-access.mjs";

const SITE = process.env.QUOTE_E2E_ORIGIN || "http://127.0.0.1:8080";
const EDITOR = "http://127.0.0.1:8095";
const MARKER = "TEST QUOTE DO NOT PROCESS";
const SECRET = "hotspot-editor-test-secret-value-32";
const SEED_FILE = new URL("../src/lib/hotspot-banner-data.json", import.meta.url);

const BRANDS = [
  ["/brands/hardy", "GET YOUR QUOTE", "SUBMIT NOW"],
  ["/brands/kroseg", "Quote builder", "Request a quote"],
  ["/brands/mdt", "Quote", "Submit"],
  ["/brands/voere", "Request a quote", "Request a quote"],
  ["/brands/falcon-optics", "Request a quote", "Request a quote"],
  ["/brands/hst-mechanik", "Request a quote", "Request a quote"],
  ["/brands/american-rifle-company", "Request a quote", "Request a quote"],
  ["/brands/grayboe", "Request a quote", "Request a quote"],
];

let browser;
let editor;
let editorData;

async function siteUp(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    return response.status < 500;
  } catch {
    return false;
  }
}

// Shipping PR #143 removed both the price row and the Go Custom price fetch.
async function assertNoPrice(band, requests) {
  await band.getByRole("button", { name: "Request a quote", exact: true }).waitFor();
  assert.equal(await band.locator(".gc-price").count(), 0);
  const text = await band.innerText();
  assert.doesNotMatch(text, /\b(?:R|ZAR)\s*\d|price on request/i);
  assert.equal(text.includes("list_price"), false);
  assert.equal(requests.length, 0, "no Go Custom price request");
}

function installQuoteRoutes(page, posts, { signedIn, priceRequests }) {
  const user = signedIn
    ? {
        id: "test-quote",
        name: MARKER,
        email: "test-quote-do-not-process@example.com",
        phone: "27820000001",
        phone_verified: true,
        verified: true,
        whatsappRequired: false,
      }
    : null;
  return Promise.all([
    page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } })),
    page.route("**/api/auth/config", (route) => route.fulfill({ json: { turnstileSiteKey: null } })),
    page.route(url => /^\/api\/go-custom\/prices\/?$/.test(url.pathname), route => {
      priceRequests.push(route.request().method());
      return route.abort();
    }),
    page.route("**/api/quote", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({ json: { terms: "", user, configuratorGroups: [], configuratorOptions: [] } });
        return;
      }
      const body = route.request().postDataJSON();
      posts.push({ url: "/api/quote", body });
      assert.equal(JSON.stringify(body).includes("list_price"), false);
      assert.equal(JSON.stringify(body).includes("cardFromPrice"), false);
      await route.fulfill({ json: { ok: true, id: "test-quote-do-not-process" } });
    }),
    page.route("**/api/enquiries", async (route) => {
      const body = route.request().postDataJSON();
      posts.push({ url: "/api/enquiries", body });
      await route.fulfill({ json: { id: "test-enquiry-do-not-process" } });
    }),
    page.route("**/api/public/content", (route) => route.fulfill({ status: 404, json: {} })),
  ]);
}

async function gap(page, selector) {
  return page.evaluate((sel) => {
    const node = document.querySelector(sel);
    if (!node) return null;
    const gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cn-gutter")) || 0;
    const rect = node.getBoundingClientRect();
    return {
      gutter,
      left: rect.left,
      right: window.innerWidth - rect.right,
      width: rect.width,
      viewport: window.innerWidth,
    };
  }, selector);
}

before(async () => {
  if (!(await siteUp(SITE))) return;
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
});

after(async () => {
  if (editor) editor.kill("SIGTERM");
  if (browser) await browser.close();
});

test("quote entry points validate, keep prices private, and submit marked test data", { timeout: 180000 }, async (t) => {
  if (!browser) return t.skip(`No site at ${SITE}`);
  const posts = [];
  const priceRequests = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await installQuoteRoutes(page, posts, { signedIn: false, priceRequests });

  for (const [path, heading, button] of BRANDS) {
    await page.goto(`${SITE}${path}`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: heading, exact: true }).scrollIntoViewIfNeeded();
    const submit = page.locator("#quote").getByRole("button", { name: button, exact: true });
    assert.equal(await submit.isDisabled(), true, `${path} stays closed until sign-in`);
  }

  await page.goto(`${SITE}/go-custom/actions`, { waitUntil: "domcontentloaded" });
  assert.equal(await page.getByRole("button", { name: "Request a quote" }).first().isDisabled(), true);
  await page.goto(`${SITE}/go-custom/barrels`, { waitUntil: "domcontentloaded" });
  assert.equal(await page.getByRole("button", { name: "Request a quote" }).first().isDisabled(), true);
  await page.goto(`${SITE}/go-custom/barreled-actions`, { waitUntil: "domcontentloaded" });
  assert.equal(await page.getByRole("button", { name: "Request a quote" }).first().isDisabled(), true);
  await page.goto(`${SITE}/brands/international-barrels/quote`, { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: /action on its own/i }).click();
  assert.equal(await page.getByRole("button", { name: "Request my quote" }).isDisabled(), true);
  await page.goto(`${SITE}/usa`, { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "Sign in to submit" }).scrollIntoViewIfNeeded();
  await page.goto(`${SITE}/specials`, { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("#quote").getByRole("button", { name: "Request a quote" }).isDisabled(), true);
  assert.equal(priceRequests.length, 0, "signed-out pages do not request prices");
  await context.close();

  const signed = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const shopper = await signed.newPage();
  await installQuoteRoutes(shopper, posts, { signedIn: true, priceRequests });

  await shopper.goto(`${SITE}/go-custom/actions`, { waitUntil: "networkidle" });
  const deuce = shopper.locator("#ibi-deuce");
  await deuce.scrollIntoViewIfNeeded();
  await assertNoPrice(deuce, priceRequests);
  await deuce.getByRole("button", { name: "Request a quote" }).click();
  await deuce.getByRole("alert").waitFor();
  assert.match(await deuce.getByRole("alert").innerText(), /Still to choose/);
  await deuce.locator("select").selectOption({ index: 1 });
  await deuce.getByLabel("Note (optional)").fill(MARKER);
  await deuce.getByRole("button", { name: "Request a quote" }).click();
  await deuce.getByText(/Quote request received/).waitFor();
  const deucePost = posts.at(-1);
  assert.equal(deucePost.url, "/api/quote");
  assert.equal(deucePost.body.source, "go-custom");
  assert.match(deucePost.body.message, /TEST QUOTE DO NOT PROCESS/);
  assert.equal(deucePost.body.totalCents, undefined);

  await shopper.goto(`${SITE}/go-custom/barrels`, { waitUntil: "domcontentloaded" });
  const barrel = shopper.locator(".gc-band").first();
  await barrel.getByRole("button", { name: "Request a quote" }).click();
  assert.match(await barrel.getByRole("alert").innerText(), /Still to choose/);
  await assertNoPrice(barrel, priceRequests);

  await shopper.goto(`${SITE}/go-custom/barreled-actions`, { waitUntil: "domcontentloaded" });
  const combo = shopper.locator(".gc-band").first();
  await combo.getByRole("button", { name: "Request a quote" }).click();
  assert.match(await combo.getByRole("alert").innerText(), /Still to choose/);
  assert.equal((await shopper.content()).includes("Coup De Gr"), false);

  await shopper.goto(`${SITE}/brands/international-barrels/quote`, { waitUntil: "networkidle" });
  await shopper.getByRole("radio", { name: /action on its own/i }).click();
  assert.match(await shopper.locator(".iq-help").innerText(), /Still to choose/);
  await shopper.getByRole("radio", { name: "Deuce 2.0 (22LR)" }).click();
  await shopper.getByRole("button", { name: "Black Nitride" }).click();
  await shopper.getByPlaceholder(/custom options/i).fill(MARKER);
  await shopper.getByRole("button", { name: "Request my quote" }).click();
  await shopper.getByRole("heading", { name: "Quote request received" }).waitFor();
  assert.equal(posts.at(-1).body.source, "ibi-quote-builder");
  assert.match(posts.at(-1).body.message, /TEST QUOTE DO NOT PROCESS/);

  await shopper.goto(`${SITE}/usa`, { waitUntil: "domcontentloaded" });
  const usa = shopper.locator("form.usa-link-card");
  await usa.scrollIntoViewIfNeeded();
  await usa.getByRole("button", { name: /Request a quote/ }).click();
  assert.equal(await usa.locator("input[name=link]").evaluate((node) => node.validity.valid), false);
  await usa.locator("input[name=link]").fill("https://example.com/test-quote-do-not-process");
  await usa.locator("textarea[name=note]").fill(MARKER);
  await usa.getByRole("button", { name: /Request a quote/ }).click();
  await shopper.getByRole("heading", { name: "Request received." }).waitFor();
  assert.equal(posts.at(-1).url, "/api/enquiries");
  assert.equal(posts.at(-1).body.subject, "SA–USA: quote from a link");
  assert.match(posts.at(-1).body.message, /TEST QUOTE DO NOT PROCESS/);

  await shopper.goto(`${SITE}/specials`, { waitUntil: "domcontentloaded" });
  const special = shopper.locator("#special-cdg-lothar, .gc-band").first();
  await special.getByRole("button", { name: "Request a quote" }).click();
  assert.match(await special.getByRole("alert").innerText(), /Still to choose/);
  const house = shopper.locator("#quote");
  await house.scrollIntoViewIfNeeded();
  await house.getByRole("button", { name: "Request a quote" }).click();
  assert.equal(posts.filter((item) => item.body?.source === "specials").length, 0);
  await house.locator("select").selectOption({ label: "ARC" });
  await house.locator("textarea").fill(MARKER);
  await house.getByRole("button", { name: "Request a quote" }).click();
  await house.getByText(/Quote received/).waitFor();
  assert.equal(posts.at(-1).body.source, "specials");
  assert.match(posts.at(-1).body.message, /Model: ARC/);
  assert.match(posts.at(-1).body.message, /TEST QUOTE DO NOT PROCESS/);

  async function submitHouse(path, source) {
    await shopper.goto(`${SITE}${path}`, { waitUntil: "domcontentloaded" });
    const form = shopper.locator("#quote");
    const button = form.getByRole("button", { name: "Request a quote" });
    await button.waitFor();
    await shopper.waitForFunction(() => {
      const node = document.querySelector("#quote button[type=submit]");
      return Boolean(node && !node.disabled);
    });
    const before = posts.length;
    await button.click();
    assert.equal(posts.length, before, `${path} keeps an empty model off the server`);
    await form.locator("select").selectOption({ index: 1 });
    await form.locator("textarea").fill(MARKER);
    await button.click();
    await form.getByText(/Quote received/).waitFor();
    assert.equal(posts.at(-1).body.source, source);
    assert.match(posts.at(-1).body.message, /TEST QUOTE DO NOT PROCESS/);
  }

  await shopper.goto(`${SITE}/brands/hardy`, { waitUntil: "domcontentloaded" });
  const hardy = shopper.locator("#quote");
  const hardySubmit = hardy.getByRole("button", { name: "SUBMIT NOW" });
  await hardySubmit.waitFor();
  await shopper.waitForFunction(() => {
    const node = document.querySelector("#quote button[type=submit]");
    return Boolean(node && !node.disabled);
  });
  const hardyBefore = posts.length;
  await hardySubmit.click();
  assert.equal(posts.length, hardyBefore, "Hardy keeps an empty quote off the server");
  await hardy.locator("select").nth(0).selectOption({ index: 2 });
  await hardy.locator("select").nth(1).selectOption({ index: 1 });
  await hardy.getByRole("group", { name: "Action" }).getByRole("radio").first().click();
  await hardy.getByLabel("Length").fill("20");
  await hardy.getByLabel("Caliber").fill("308");
  await hardy.getByLabel("Contour").fill("Sporter");
  await hardy.getByRole("group", { name: "Accessories" }).getByRole("radio").first().click();
  await hardySubmit.click();
  await hardy.getByText(/Quote received/).waitFor();
  assert.equal(posts.at(-1).body.source, "hardy-house");
  assert.match(posts.at(-1).body.message, /Project X/);

  await shopper.goto(`${SITE}/brands/kroseg`, { waitUntil: "domcontentloaded" });
  const kroseg = shopper.locator("#quote");
  const krosegSubmit = kroseg.getByRole("button", { name: "Request a quote", exact: true });
  await krosegSubmit.waitFor();
  await shopper.waitForFunction(() => {
    const node = document.querySelector("#quote button[type=submit]");
    return Boolean(node && !node.disabled);
  });
  await kroseg.locator("select").nth(0).selectOption({ index: 1 });
  await kroseg.locator("select").nth(1).selectOption({ index: 1 });
  await kroseg.locator("select").nth(2).selectOption({ index: 1 });
  await krosegSubmit.click();
  await kroseg.getByText(/Quote received/).waitFor();
  assert.equal(posts.at(-1).body.source, "kroseg-house");
  assert.match(posts.at(-1).body.message, /Hunter/);

  await shopper.goto(`${SITE}/brands/mdt`, { waitUntil: "domcontentloaded" });
  const mdt = shopper.locator("#quote");
  const mdtSubmit = mdt.getByRole("button", { name: "Submit" });
  await mdtSubmit.waitFor();
  await shopper.waitForFunction(() => {
    const node = document.querySelector("#quote button[type=submit]");
    return Boolean(node && !node.disabled);
  });
  await mdt.locator("select").selectOption({ label: "HNT26 Chassis" });
  await mdt.getByLabel("Note").fill(MARKER);
  await mdtSubmit.click();
  await mdt.getByText(/Quote received/).waitFor();
  assert.equal(posts.at(-1).body.source, "mdt-house");
  assert.match(posts.at(-1).body.message, /TEST QUOTE DO NOT PROCESS/);

  await submitHouse("/brands/voere", "voere-house");
  await submitHouse("/brands/falcon-optics", "falcon-house");
  await submitHouse("/brands/hst-mechanik", "hst-house");
  await submitHouse("/brands/grayboe", "grayboe-house");
  await submitHouse("/brands/american-rifle-company", "arc-house");

  assert.equal(priceRequests.length, 0, "signed-in pages do not request prices");
  await signed.close();
});

test("hotspot canvases stay inside the gutter and a pin opens", { timeout: 120000 }, async (t) => {
  if (!browser) return t.skip(`No site at ${SITE}`);
  const pages = [
    ["/", ".home-feature-hotspot .hotspot-canvas"],
    ["/brands/american-rifle-company", ".home-feature-hotspot .hotspot-canvas"],
    ["/brands/mdt", ".home-feature-hotspot .hotspot-canvas"],
    ["/brands/grayboe", ".home-feature-hotspot .hotspot-canvas"],
    ["/specials", ".sp-hotspots .hotspot-canvas"],
  ];
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    for (const [path, selector] of pages) {
      await page.goto(`${SITE}${path}`, { waitUntil: "networkidle" });
      const canvas = page.locator(selector).first();
      await canvas.scrollIntoViewIfNeeded();
      const box = await gap(page, selector);
      assert.ok(box, `${path} at ${width} has a hotspot canvas`);
      assert.ok(box.left >= box.gutter - 1, `${path} at ${width} left ${box.left} is inside gutter ${box.gutter}`);
      assert.ok(box.right >= box.gutter - 1, `${path} at ${width} right ${box.right} is inside gutter ${box.gutter}`);
    }
    await context.close();
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${SITE}/brands/grayboe`, { waitUntil: "networkidle" });
  const pin = page.locator(".home-feature-hotspot .hotspot-pin").first();
  await pin.scrollIntoViewIfNeeded();
  const label = (await pin.getAttribute("aria-label")) || "";
  await pin.click();
  await page.getByRole("dialog", { name: label }).waitFor();
  await page.getByRole("button", { name: "Close" }).click();
  await context.close();
});

test("the hotspot editor adds, moves, edits, deletes, publishes, and unpublishes", { timeout: 180000 }, async (t) => {
  if (!browser) return t.skip(`No site at ${SITE}`);
  const beforeSeed = readFileSync(SEED_FILE, "utf8");
  editorData = mkdtempSync(join(tmpdir(), "cn-hotspot-e2e-"));
  await new Promise((resolve, reject) => {
    const setup = spawn("node", ["scripts/setup-data.mjs"], {
      cwd: new URL("../", import.meta.url),
      env: { ...process.env, CUSTOM_NATION_DATA_DIR: editorData },
    });
    setup.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`setup-data exited ${code}`))));
  });
  editor = spawn(
    "node",
    ["node_modules/vite/bin/vite.js", "dev", "--host", "127.0.0.1", "--port", "8095", "--strictPort"],
    {
      cwd: new URL("../", import.meta.url),
      env: {
        ...process.env,
        AUTH_SECRET: SECRET,
        CUSTOM_NATION_ADMIN_EMAILS: "editor@example.test",
        CUSTOM_NATION_PUBLIC_ORIGIN: EDITOR,
        CUSTOM_NATION_DATA_DIR: editorData,
        VITE_CN_SHOW_SITE: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let ready = false;
  const log = [];
  const watch = (chunk) => {
    log.push(String(chunk));
    if (/Local:/.test(stripVTControlCharacters(String(chunk)))) ready = true;
  };
  editor.stdout.on("data", watch);
  editor.stderr.on("data", watch);
  const deadline = Date.now() + 90000;
  while (!ready && Date.now() < deadline) {
    if (await siteUp(`${EDITOR}/auth/staff`)) {
      ready = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.equal(ready, true, `editor server did not start\n${log.join("").slice(-2000)}`);

  const token = seal(
    { sub: "test-hotspot-editor", email: "editor@example.test", name: "Hotspot editor test", exp: Math.floor(Date.now() / 1000) + 3600 },
    "staff",
    SECRET,
  );
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addCookies([{ name: "cn_staff_session", value: token, url: EDITOR }]);
  const page = await context.newPage();
  page.on("dialog", (dialog) => dialog.accept());
  page.on("response", response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && path.startsWith("/src/")) console.log("Module", path, response.status());
    if (path.startsWith("/api/cms/v2/") || path === "/api/staff/session") console.log("Editor response", path, response.status());
  });
  await page.goto(`${EDITOR}/operations`, { waitUntil: "networkidle" });
  assert.match(new URL(page.url()).pathname, /\/operations$/);
  const tab = page.getByRole("tab", { name: "Hotspots", exact: true });
  const website = page.locator("aside[aria-label='Operations navigation']").getByRole("button", { name: "Website", exact: true });
  await website.waitFor().catch(async error => {
    console.log("Session", new URL(page.url()).pathname, await page.locator("h1").allTextContents());
    throw error;
  });
  const { bindEditor } = await import("./editor-d1.mjs");
  const { publicState, savedDraft } = await bindEditor(context, EDITOR, SECRET);
  await website.click();
  await tab.waitFor().catch(async error => {
    console.log("Website shell", new URL(page.url()).pathname, await website.getAttribute("aria-current"),
      await page.getByRole("tab").allTextContents(), await page.locator(".ops-title").allTextContents());
    throw error;
  });
  await tab.click();
  await page.locator(".ops-list-card").filter({ hasText: "/grayboe-hotspot" }).click();
  await page.getByLabel("Banner name", { exact: true }).waitFor();
  const editorCanvas = page.getByTestId("banner-editor");
  await editorCanvas.scrollIntoViewIfNeeded();
  const pins = editorCanvas.getByTestId("banner-pin");
  const beforePins = await pins.count();
  const box = await editorCanvas.boundingBox();
  await editorCanvas.click({ position: { x: Math.round(box.width * 0.22), y: Math.round(box.height * 0.3) } });
  assert.equal(await pins.count(), beforePins + 1);
  await page.getByLabel(/^Pin #\d+ label/).last().fill("TEST PIN REMOVE");
  const addedBox = await pins.last().boundingBox();
  await page.mouse.move(addedBox.x + addedBox.width / 2, addedBox.y + addedBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(addedBox.x + 70, addedBox.y + 24);
  await page.mouse.up();
  await page.getByRole("button", { name: "Remove pin" }).last().click();
  assert.equal(await pins.count(), beforePins);

  await pins.first().click();
  const position = await pins.first().getAttribute("title");
  const moved = await pins.first().boundingBox();
  await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2);
  await page.mouse.down();
  await page.mouse.move(moved.x + 60, moved.y + 20);
  await page.mouse.up();
  assert.notEqual(await pins.first().getAttribute("title"), position);
  await page.getByLabel(/^Pin #\d+ label/).first().fill("TEST HOTSPOT DO NOT KEEP");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByText("Draft saved.", { exact: true }).first().waitFor();
  // The current public API only returns overrides. The brand page fills
  // unpublished slots from the built-in banner using this same selector.
  const { hotspotBannersFor } = await import("../src/lib/hotspot-banner.ts");
  const visibleBanners = (content) => hotspotBannersFor(["grayboe-hotspot"], content.hotspotBanners);
  const drafted = await publicState();
  assert.equal(savedDraft("grayboe-hotspot").pins[0].label, "TEST HOTSPOT DO NOT KEEP");
  assert.equal(
    visibleBanners(drafted).find((item) => item.slug === "grayboe-hotspot").pins.some((pin) => pin.name === "TEST HOTSPOT DO NOT KEEP"),
    false,
  );

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByText("Published live to customnation.co.za.", { exact: true }).first().waitFor();
  const live = await publicState();
  const livePin = live.hotspotBanners.find((item) => item.slug === "grayboe-hotspot").pins.find((pin) => pin.name === "TEST HOTSPOT DO NOT KEEP");
  assert.ok(livePin);

  const seen = await context.newPage();
  await seen.goto(`${EDITOR}/brands/grayboe`, { waitUntil: "networkidle" });
  await seen.getByRole("button", { name: "TEST HOTSPOT DO NOT KEEP" }).waitFor();

  await page.getByRole("button", { name: "Unpublish" }).click();
  await page.getByText("Updated (unpublish).", { exact: true }).first().waitFor();
  assert.equal(savedDraft("grayboe-hotspot").pins[0].label, "TEST HOTSPOT DO NOT KEEP");
  const restored = await publicState();
  assert.equal(
    visibleBanners(restored).find((item) => item.slug === "grayboe-hotspot").pins.some((pin) => pin.name === "TEST HOTSPOT DO NOT KEEP"),
    false,
  );
  await seen.reload({ waitUntil: "networkidle" });
  assert.equal(await seen.getByRole("button", { name: "TEST HOTSPOT DO NOT KEEP" }).count(), 0);
  assert.equal(readFileSync(SEED_FILE, "utf8"), beforeSeed);
  await context.close();
  editor.kill("SIGTERM");
  editor = null;
});

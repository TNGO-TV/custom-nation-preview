import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { seal, staffUser } from "./staff-access.mjs";
import { handleCmsV2Api } from "../server/cms-v2.ts";
import { getPlatformProxy } from "wrangler";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const configPath = join(await mkdtemp(join(tmpdir(), "article-offline-")), "wrangler.json");
await writeFile(configPath, JSON.stringify({
  name: "article-offline",
  compatibility_date: "2026-01-01",
  d1_databases: [{ binding: "DB", database_name: "article-offline", database_id: crypto.randomUUID() }],
}));
const platform = await getPlatformProxy({ configPath, persist: false, remoteBindings: false });
try {
  const db = platform.env.DB;
  const schema = await readFile(new URL("../migrations/cms/0015_cms_v2_and_tngo.sql", import.meta.url), "utf8");
  for (const sql of schema.replace(/^--.*$/gm, "").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  const origin = process.env.STORE_E2E_ORIGIN;
  assert.equal(origin, "http://127.0.0.1:8080");
  const email = process.env.STORE_E2E_STAFF;
  const secret = process.env.STORE_E2E_SECRET;
  const auth = { AUTH_SECRET: secret, CUSTOM_NATION_ADMIN_EMAILS: email, CUSTOM_NATION_PUBLIC_ORIGIN: origin };
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const token = seal({ sub: "fixture", email, name: "Editor", exp: Math.floor(Date.now() / 1000) + 3600 }, "staff", secret);
    await context.addCookies([{ name: "cn_staff_session", value: token, url: origin }]);
    let holdNextReply, holdHistory;
    await context.route(origin + "/api/cms/v2/**", async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (!["/api/cms/v2/save", "/api/cms/v2/list", "/api/cms/v2/revisions"].includes(path)) return route.abort();
      const request = new Request(req.url(), { method: req.method(), headers: await req.allHeaders(), body: req.postDataBuffer() ?? undefined });
      const response = await handleCmsV2Api(path, request, staffUser(request, auth), db);
      if (path === "/api/cms/v2/save" && holdNextReply) {
        const pause = holdNextReply;
        holdNextReply = undefined;
        await pause();
      }
      if (path === "/api/cms/v2/revisions" && holdHistory) {
        const pause = holdHistory;
        holdHistory = undefined;
        await pause();
      }
      await route.fulfill({ status: response.status, json: await response.json() });
    });
    async function editor() {
      const page = await context.newPage();
      await page.goto(origin + "/operations", { waitUntil: "networkidle" });
      const homepage = page.waitForResponse(r => r.url().includes("kind=homepage"));
      await page.locator("aside[aria-label='Operations navigation']").getByRole("button", { name: "Website", exact: true }).click();
      assert.equal((await homepage).status(), 200);
      const news = page.waitForResponse(r => r.url().includes("kind=news"));
      await page.getByRole("tab", { name: "News", exact: true }).click();
      assert.equal((await news).status(), 200);
      await page.getByLabel("Headline", { exact: true }).waitFor();
      return page;
    }
    async function save(page, title, status) {
      await page.getByLabel("Headline", { exact: true }).fill(title);
      const response = page.waitForResponse(r => r.url().endsWith("/api/cms/v2/save"));
      await page.getByRole("button", { name: "Save draft", exact: true }).click();
      const result = await response;
      assert.equal(result.status(), status, await result.text());
      if (status === 200) await page.getByText("Draft saved.", { exact: true }).waitFor();
    }
    const first = await editor();
    await first.getByPlaceholder(/Title \(e.g./).fill("Fixture");
    await first.getByRole("button", { name: "New draft", exact: true }).click();
    await save(first, "Initial", 200);
    const second = await editor();
    await save(first, "First edit", 200);
    await save(second, "Second edit", 409);
    const review = second.getByRole("region", { name: "Article review" });
    await review.waitFor();
    assert.match(await review.innerText(), /First edit/);
    assert.equal(await second.getByLabel("Headline", { exact: true }).inputValue(), "Second edit");
    await review.getByRole("button").click();
    await save(second, "Merged edits", 200);
    const history = (await db.prepare("SELECT snapshot_json FROM cms_revisions ORDER BY revision").all()).results;
    assert.deepEqual(history.map(row => JSON.parse(row.snapshot_json).name), ["Initial", "First edit", "Merged edits"]);
    assert.equal((await db.prepare("SELECT status FROM cms_documents").first()).status, "draft");
    async function delayedSave(title, whileWaiting) {
      const path = origin + "/api/cms/v2/save";
      let resume, notify;
      const hold = new Promise(resolve => { resume = resolve; });
      const arrived = new Promise(resolve => { notify = resolve; });
      holdNextReply = () => { notify(); return hold; };
      await second.getByLabel("Headline", { exact: true }).fill(title);
      const response = second.waitForResponse(r => r.url() === path);
      const saveButton = second.getByRole("button", { name: "Save draft", exact: true });
      await saveButton.click();
      await arrived;
      try { await whileWaiting(); } finally { resume(); }
      const ack = await response;
      assert.equal(ack.status(), 200, await ack.text());
      await second.waitForFunction(() => [...document.querySelectorAll("button")].some(
        button => button.textContent.trim() === "Save draft" && !button.disabled));
    }

    const headline = second.getByLabel("Headline", { exact: true });
    await delayedSave("Submitted draft", () => headline.fill("Typed while waiting"));
    assert.equal(await headline.inputValue(), "Typed while waiting");
    await second.getByText("Earlier changes saved. Your newer edits are still unsaved.", { exact: true }).waitFor();
    await save(second, "Typed while waiting", 200);
    await delayedSave("Another submitted draft", async () => {
      await second.getByPlaceholder(/Title \(e.g./).fill("Next fixture");
      await second.getByRole("button", { name: "New draft", exact: true }).click();
      await headline.fill("Unrelated local work");
    });
    assert.equal(await headline.inputValue(), "Unrelated local work");
    await save(second, "Unrelated local work", 200);
    const drafts = (await db.prepare("SELECT draft_json, status FROM cms_documents ORDER BY slug").all()).results;
    assert.deepEqual(drafts.map(row => [JSON.parse(row.draft_json).name, row.status]), [
      ["Another submitted draft", "draft"], ["Unrelated local work", "draft"],
    ]);
    const historyButton = second.getByRole("button", { name: "History", exact: true });
    const historyTitle = second.getByText("Revision History", { exact: true });
    const beginHistory = () => second.waitForResponse(r => r.url().includes("/api/cms/v2/revisions?"));
    let releaseHistory, reportHistory;
    const historyGate = new Promise(resolve => { releaseHistory = resolve; });
    const captured = new Promise(resolve => { reportHistory = resolve; });
    holdHistory = () => { reportHistory(); return historyGate; };
    const delayed = beginHistory();
    await historyButton.click();
    await captured;
    try {
      await second.getByText("Loading article history…", { exact: true }).waitFor({ timeout: 3000 });
      await second.getByPlaceholder(/Title \(e.g./).fill("Unsaved third draft");
      await second.getByRole("button", { name: "New draft", exact: true }).click();
    } finally { releaseHistory(); }
    const earlier = await delayed;
    assert.equal(earlier.status(), 200);
    assert.equal((await earlier.json()).revisions.length, 1);
    assert.equal(await historyTitle.count(), 0, "previous draft history remains closed after selection");
    const newHistory = beginHistory();
    await historyButton.click();
    assert.equal((await newHistory).status(), 200);
    await second.getByText("No saved revisions yet.", { exact: true }).waitFor();
    assert.equal(await second.getByText("Rev 1", { exact: true }).count(), 0);
    console.log("PASS isolated delayed history after draft selection");
    console.log("PASS isolated delayed article save and draft selection");
    console.log("PASS isolated Chromium article draft conflict and recovery on local D1");
  } finally {
    await browser.close();
  }
} finally {
  await platform.dispose();
}

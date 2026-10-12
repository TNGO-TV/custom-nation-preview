import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { accessResponse } from "./staff-access.mjs";
import {
  blocksToBody,
  handleNewsImportApi,
  newsSitemap,
  runNotionImport,
  syncDue,
  todaySast,
} from "../server/notion-import.ts";
import { articleBlocks, inlineParts } from "../src/lib/news.ts";

const ORIGIN = "https://customnation.co.za";
const ENV = { NOTION_TOKEN: "secret_test_token_value" };
const NOW = new Date("2026-10-13T06:00:00Z"); // Tuesday 08:00 SAST
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);

async function db() {
  const d1 = sqliteD1();
  for (const file of ["0001_editorial.sql", "0006_media.sql", "0007_sync_state.sql"])
    d1.raw.exec(await readFile(new URL(`../migrations/cms/${file}`, import.meta.url), "utf8"));
  return d1;
}

const rt = (text, href = null) => [{ plain_text: text, href }];
function row(id, { title, slug, date, status = "Approved", hero = null }) {
  return {
    id,
    properties: {
      Title: { type: "title", title: rt(title) },
      Slug: { type: "rich_text", rich_text: rt(slug) },
      "Publish date": { type: "date", date: date ? { start: date } : null },
      Description: { type: "rich_text", rich_text: rt("A short summary for the card.") },
      "SEO title": { type: "rich_text", rich_text: rt("Best calibre for kudu | Custom Nation") },
      "SEO description": { type: "rich_text", rich_text: rt("What South African hunters should use on kudu, and why.") },
      "Hero image URL": { type: "url", url: hero },
      Status: { type: "select", select: { name: status } },
    },
  };
}
const BLOCKS = [
  { id: "b1", type: "paragraph", paragraph: { rich_text: [{ plain_text: "Kudu are big. Read the " }, { plain_text: "SAPS guide", href: "https://www.saps.gov.za/services/firearms.php" }, { plain_text: "." }] } },
  { id: "b2", type: "heading_2", heading_2: { rich_text: rt("Shot placement") } },
  { id: "b3", type: "bulleted_list_item", bulleted_list_item: { rich_text: rt("Heart and lungs") } },
  { id: "b4", type: "numbered_list_item", numbered_list_item: { rich_text: rt("Wait for broadside") } },
  { id: "b5", type: "quote", quote: { rich_text: rt("Placement beats power.") } },
  { id: "b6", type: "image", image: { type: "file", file: { url: "https://prod-files.notion.example/x.jpg" }, caption: rt("Bushveld kudu") } },
  { id: "b7", type: "divider", divider: {} },
];

/** Minimal fake Notion API + image host. Records every call. */
function fakeFetch(rows, { blocks = BLOCKS, failPatch = false } = {}) {
  const calls = [];
  const impl = async function (url, init = {}) {
    // Like Workers' fetch: refuse to run with a `this` other than undefined/globalThis.
    if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : undefined, headers: init.headers });
    const u = String(url);
    if (u.includes("/databases/") && u.endsWith("/query")) {
      const filter = JSON.parse(init.body).filter;
      assert.deepEqual(filter, { property: "Status", select: { equals: "Approved" } });
      return Response.json({ results: rows.filter((r) => r.properties.Status.select.name === "Approved") });
    }
    if (u.includes("/blocks/")) return Response.json({ results: blocks, has_more: false, next_cursor: null });
    if (u.includes("/pages/")) return failPatch ? new Response("{}", { status: 500 }) : Response.json({ ok: true });
    if (u.startsWith("https://prod-files.notion.example/") || u.startsWith("https://images.example/")) return new Response(JPEG, { headers: { "content-type": "image/jpeg" } });
    return new Response("nope", { status: 404 });
  };
  return { impl, calls };
}

async function published(d1, slug) {
  const r = await d1.prepare("SELECT published_json, last_action, updated_by FROM cn_editorial_records WHERE kind='article' AND slug=?").bind(slug).first();
  return r ? { ...r, content: JSON.parse(r.published_json) } : null;
}

describe("Notion → News importer", () => {
  test("does nothing without a Notion token", async () => {
    const d1 = await db();
    const { impl, calls } = fakeFetch([row("p1", { title: "T", slug: "t", date: "2026-10-12" })]);
    const result = await runNotionImport(d1, {}, { now: NOW, fetchImpl: impl });
    assert.equal(result.ran, false);
    assert.equal(calls.length, 0);
  });

  test("publishes approved, due articles and marks them Published in Notion", async () => {
    const d1 = await db();
    const rows = [
      row("11111111111111111111111111111111", { title: "Best calibre for kudu", slug: "best-calibre-for-kudu", date: "2026-10-13", hero: "https://images.example/kudu.jpg" }),
      row("22222222222222222222222222222222", { title: "Later story", slug: "later-story", date: "2026-10-15" }),
      row("33333333333333333333333333333333", { title: "Still a draft", slug: "draft-story", date: "2026-10-12", status: "Draft" }),
    ];
    const { impl, calls } = fakeFetch(rows);
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.equal(result.ran, true);
    assert.deepEqual(result.imported, ["best-calibre-for-kudu"]);
    assert.deepEqual(result.waiting, ["Later story"]);
    assert.deepEqual(result.errors, []);

    const article = await published(d1, "best-calibre-for-kudu");
    assert.equal(article.last_action, "import");
    assert.equal(article.updated_by, "notion-import");
    assert.equal(article.content.name, "Best calibre for kudu");
    assert.equal(article.content.publishedAt, "2026-10-13");
    assert.equal(article.content.seoTitle, "Best calibre for kudu | Custom Nation");
    assert.match(article.content.image, /^\/images\/uploads\/[0-9a-f-]{36}\.jpg$/);
    assert.equal(await published(d1, "later-story"), null);
    assert.equal(await published(d1, "draft-story"), null);

    const blocks = articleBlocks(article.content.body);
    assert.deepEqual(blocks.map((b) => b.type), ["p", "h2", "list", "quote", "photo"]);
    assert.deepEqual(inlineParts(blocks[0].text), [
      { text: "Kudu are big. Read the " },
      { text: "SAPS guide", href: "https://www.saps.gov.za/services/firearms.php" },
      { text: "." },
    ]);
    assert.deepEqual(blocks[2].items, ["Heart and lungs", "Wait for broadside"]);
    // Notion's expiring file link was copied into cn_media, never stored as-is.
    assert.match(blocks[4].src, /^\/images\/uploads\//);
    assert.equal(blocks[4].caption, "Bushveld kudu");

    const patch = calls.find((c) => c.method === "PATCH");
    assert.ok(patch.url.endsWith("/pages/11111111111111111111111111111111"));
    assert.deepEqual(patch.body.properties, {
      Status: { select: { name: "Published" } },
      "Live URL": { url: `${ORIGIN}/news/best-calibre-for-kudu` },
    });
    assert.equal(calls[0].headers.Authorization, "Bearer secret_test_token_value");
    assert.equal(calls[0].headers["Notion-Version"], "2022-06-28");
  });

  test("re-approving an article updates it instead of duplicating it", async () => {
    const d1 = await db();
    const first = fakeFetch([row("p1", { title: "First title", slug: "same-slug", date: "2026-10-12" })]);
    await runNotionImport(d1, ENV, { now: NOW, fetchImpl: first.impl });
    const second = fakeFetch([row("p1", { title: "Fixed title", slug: "same-slug", date: "2026-10-12" })]);
    const later = new Date(NOW.getTime() + 20 * 60 * 1000);
    const result = await runNotionImport(d1, ENV, { now: later, fetchImpl: second.impl });
    assert.deepEqual(result.imported, ["same-slug"]);
    const { n } = await d1.prepare("SELECT COUNT(*) AS n FROM cn_editorial_records WHERE slug='same-slug'").first();
    assert.equal(n, 1);
    assert.equal((await published(d1, "same-slug")).content.name, "Fixed title");
  });

  test("bad rows are reported, never published, and don't stop the others", async () => {
    const d1 = await db();
    const { impl } = fakeFetch([
      row("p1", { title: "Bad slug", slug: "Not A Slug!", date: "2026-10-12" }),
      row("p2", { title: "Good one", slug: "good-one", date: "2026-10-12" }),
    ]);
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.deepEqual(result.imported, ["good-one"]);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].title, "Bad slug");
    assert.match(result.errors[0].error, /Moved to Hold/);
    assert.equal(await published(d1, "not-a-slug"), null);
  });

  test("broken rows go to Hold so they can't block good articles behind them", async () => {
    const d1 = await db();
    const rows = [
      ...Array.from({ length: 8 }, (_, i) => row(`bad${i}`, { title: `Bad ${i}`, slug: "BAD SLUG", date: "2026-10-12" })),
      row("good", { title: "Good", slug: "good", date: "2026-10-12" }),
    ];
    const { impl, calls } = fakeFetch(rows);
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.deepEqual(result.imported, ["good"]);
    const holds = calls.filter((c) => c.method === "PATCH" && c.body.properties.Status.select.name === "Hold");
    assert.equal(holds.length, 8);
  });

  test("due articles over the per-run limit are queued, not shown as later-dated", async () => {
    const d1 = await db();
    const rows = Array.from({ length: 8 }, (_, i) => row(`p${i}`, { title: `Story ${i}`, slug: `story-${i}`, date: "2026-10-12" }));
    rows.push(row("future", { title: "Future", slug: "future", date: "2026-11-01" }));
    const { impl } = fakeFetch(rows);
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.equal(result.imported.length, 6);
    assert.deepEqual(result.queued, ["Story 6", "Story 7"]);
    assert.deepEqual(result.waiting, ["Future"]);
  });

  test("if Notion can't be marked Published, the article counts as published and photos aren't duplicated on retry", async () => {
    const d1 = await db();
    const rows = [row("p1", { title: "Photo story", slug: "photo-story", date: "2026-10-12", hero: "https://images.example/h.jpg?sig=1" })];
    const first = fakeFetch(rows, { failPatch: true });
    const r1 = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: first.impl });
    assert.deepEqual(r1.imported, ["photo-story"]);
    assert.deepEqual(r1.errors, []);
    assert.match(r1.warnings[0].error, /Published, but Notion could not be updated/);
    const { n: before } = await d1.prepare("SELECT COUNT(*) AS n FROM cn_media").first();
    const second = fakeFetch([row("p1", { title: "Photo story", slug: "photo-story", date: "2026-10-12", hero: "https://images.example/h.jpg?sig=2" })]);
    const r2 = await runNotionImport(d1, ENV, { now: new Date(NOW.getTime() + 20 * 60 * 1000), fetchImpl: second.impl });
    assert.deepEqual(r2.imported, ["photo-story"]);
    const { n: after } = await d1.prepare("SELECT COUNT(*) AS n FROM cn_media").first();
    assert.equal(after, before);
    assert.equal(before, 2); // hero + the in-body photo
  });

  test("an uploaded Hero image wins over the URL, and an oversize photo is reported", async () => {
    const d1 = await db();
    const r = row("p1", { title: "Upload", slug: "upload", date: "2026-10-12", hero: "https://images.example/link.jpg" });
    r.properties["Hero image"] = { type: "files", files: [{ type: "file", name: "hero.jpg", file: { url: "https://prod-files.notion.example/hero.jpg?sig=a" } }] };
    const { impl, calls } = fakeFetch([r]);
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.deepEqual(result.imported, ["upload"]);
    assert.deepEqual(result.warnings, []);
    assert.ok(calls.some((c) => c.url.startsWith("https://prod-files.notion.example/hero.jpg")));
    assert.ok(!calls.some((c) => c.url.startsWith("https://images.example/link.jpg")));
    assert.match((await published(d1, "upload")).content.image, /^\/images\/uploads\//);

    const big = row("p2", { title: "Big photo", slug: "big-photo", date: "2026-10-12" });
    big.properties["Hero image"] = { type: "files", files: [{ type: "file", name: "big.jpg", file: { url: "https://big.example/big.jpg" } }] };
    const inner = fakeFetch([big]).impl;
    const bigFetch = async (url, init) => {
      if (String(url).startsWith("https://big.example/")) return new Response(new Uint8Array(1_500_000), { headers: { "content-length": "1500000" } });
      return inner(url, init);
    };
    const r2 = await runNotionImport(d1, ENV, { now: new Date(NOW.getTime() + 20 * 60 * 1000), fetchImpl: bigFetch });
    assert.deepEqual(r2.imported, ["big-photo"]);
    assert.match(r2.warnings[0].error, /headline photo couldn't be used/);
    assert.equal((await published(d1, "big-photo")).content.image, undefined);
  });

  test("an empty body is refused", async () => {
    const d1 = await db();
    const { impl } = fakeFetch([row("p1", { title: "Empty", slug: "empty", date: "2026-10-12" })], { blocks: [] });
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.deepEqual(result.imported, []);
    assert.match(result.errors[0].error, /empty/);
  });

  test("background runs are throttled to one per 15 minutes", async () => {
    const d1 = await db();
    assert.equal(await syncDue(d1, NOW), true);
    const { impl } = fakeFetch([]);
    assert.equal((await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl })).ran, true);
    const fiveLater = new Date(NOW.getTime() + 5 * 60 * 1000);
    assert.equal(await syncDue(d1, fiveLater), false);
    assert.equal((await runNotionImport(d1, ENV, { now: fiveLater, fetchImpl: impl })).ran, false);
    // Staff "Import now" only waits out the 2-minute run lock.
    assert.equal((await runNotionImport(d1, ENV, { now: fiveLater, fetchImpl: impl, force: true })).ran, true);
  });

  test("Notion errors never echo the response body", async () => {
    const d1 = await db();
    const impl = async () => new Response(JSON.stringify({ message: "private workspace detail" }), { status: 401 });
    const result = await runNotionImport(d1, ENV, { now: NOW, fetchImpl: impl });
    assert.equal(result.errors.length, 1);
    assert.doesNotMatch(result.errors[0].error, /private workspace detail/);
    assert.match(result.errors[0].error, /401/);
  });

  test("the import endpoint is staff-only and same-origin", async () => {
    const env = { AUTH_SECRET: "notion-import-test-secret-".repeat(3), CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN, CUSTOM_NATION_ADMIN_EMAILS: "editor@example.com" };
    const denied = await accessResponse(new Request(`${ORIGIN}/api/news/import`, { method: "POST", headers: { origin: ORIGIN } }), { env });
    assert.equal(denied?.status, 401);
    const d1 = await db();
    const anonymous = await handleNewsImportApi(new Request(`${ORIGIN}/api/news/import`, { method: "POST" }), null, d1, ENV);
    assert.equal(anonymous.status, 401);
    const notConnected = await handleNewsImportApi(new Request(`${ORIGIN}/api/news/import`, { method: "POST" }), { email: "editor@example.com" }, d1, {});
    assert.equal(notConnected.status, 503);
    const { impl } = fakeFetch([row("p1", { title: "Now", slug: "now", date: "2026-10-01" })]);
    const ok = await handleNewsImportApi(new Request(`${ORIGIN}/api/news/import`, { method: "POST" }), { email: "editor@example.com" }, d1, ENV, impl);
    assert.equal(ok.status, 200);
    assert.deepEqual((await ok.json()).imported, ["now"]);
    const status = await handleNewsImportApi(new Request(`${ORIGIN}/api/news/import`), { email: "editor@example.com" }, d1, ENV);
    const body = await status.json();
    assert.equal(body.configured, true);
    assert.ok(body.lastFinishedAt);
    assert.equal(JSON.stringify(body).includes("secret_test_token_value"), false);
  });

  test("the news sitemap and robots.txt list every published article", async () => {
    const xml = newsSitemap([{ slug: "best-calibre-for-kudu", publishedAt: "2026-10-13" }]);
    assert.match(xml, /<loc>https:\/\/customnation\.co\.za\/news\/best-calibre-for-kudu<\/loc><lastmod>2026-10-13<\/lastmod>/);
    assert.match(xml, /<loc>https:\/\/customnation\.co\.za\/news<\/loc>/);
    const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
    assert.match(robots, /Sitemap: https:\/\/customnation\.co\.za\/news-sitemap\.xml/);
  });

  test("dates use South African time and links only allow https or site paths", async () => {
    assert.equal(todaySast(new Date("2026-10-12T22:30:00Z")), "2026-10-13");
    assert.deepEqual(inlineParts("[bad](javascript:alert(1)) and [ok](/brands/hardy)"), [
      { text: "[bad](javascript:alert(1)) and " },
      { text: "ok", href: "/brands/hardy" },
    ]);
    assert.deepEqual(inlineParts("[x](//evil.example)"), [{ text: "x" }]);
    const body = await blocksToBody([{ id: "i", type: "image", image: { type: "external", external: { url: "https://images.example/a.jpg" }, caption: [] } }], async () => "");
    assert.equal(body, "");
  });
});

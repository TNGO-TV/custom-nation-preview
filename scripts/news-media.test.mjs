import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { accessResponse } from "./staff-access.mjs";
import { handleMediaApi } from "../server/media-api.ts";
import { articleBlocks } from "../src/lib/news.ts";

const ORIGIN = "https://customnation.co.za";
const env = { AUTH_SECRET: "news-media-test-secret-".repeat(3), CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN, CUSTOM_NATION_ADMIN_EMAILS: "editor@example.com" };
const staff = { email: "editor@example.com" };
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);

async function mediaDb() {
  const db = sqliteD1();
  db.raw.exec(await readFile(new URL("../migrations/cms/0006_media.sql", import.meta.url), "utf8"));
  return db;
}
const post = (body, query = "") =>
  new Request(`${ORIGIN}/api/media${query}`, { method: "POST", headers: { origin: ORIGIN, "content-type": "image/jpeg" }, body });

describe("staff photo uploads", () => {
  test("the access gate keeps /api/media staff-only and leaves /images/uploads public", async () => {
    const denied = await accessResponse(post(JPEG), { env });
    assert.equal(denied?.status, 401);
    assert.equal(await accessResponse(new Request(`${ORIGIN}/images/uploads/x.jpg`), { env }), null);
    assert.equal(await accessResponse(new Request(`${ORIGIN}/api/news`), { env }), null);
    assert.equal((await accessResponse(new Request(`${ORIGIN}/api/news`, { method: "POST", headers: { origin: ORIGIN } }), { env }))?.status, 401);
  });

  test("uploads, lists and serves a JPEG", async () => {
    const db = await mediaDb();
    assert.equal((await handleMediaApi("/api/media", post(JPEG), null, db))?.status, 401);
    const created = await handleMediaApi("/api/media", post(JPEG, "?w=1600&h=900&name=hero.jpg"), staff, db);
    assert.equal(created?.status, 201);
    const { url } = await created.json();
    assert.match(url, /^\/images\/uploads\/[0-9a-f-]{36}\.jpg$/);
    const served = await handleMediaApi(url, new Request(ORIGIN + url), null, db);
    assert.equal(served?.status, 200);
    assert.equal(served.headers.get("content-type"), "image/jpeg");
    assert.deepEqual(new Uint8Array(await served.arrayBuffer()), JPEG);
    const wrongExt = url.replace(/\.jpg$/, ".png");
    assert.equal((await handleMediaApi(wrongExt, new Request(ORIGIN + wrongExt), null, db))?.status, 404);
    const list = await (await handleMediaApi("/api/media", new Request(`${ORIGIN}/api/media`), staff, db)).json();
    assert.equal(list.items.length, 1);
    assert.equal(list.items[0].url, url);
    assert.equal(list.items[0].original_name, "hero.jpg");
  });

  test("rejects files that are not real images, and oversize files", async () => {
    const db = await mediaDb();
    const html = new TextEncoder().encode("<script>alert(1)</script>");
    assert.equal((await handleMediaApi("/api/media", post(html), staff, db))?.status, 415);
    assert.equal((await handleMediaApi("/api/media", post(new Uint8Array(0)), staff, db))?.status, 400);
    const big = new Uint8Array(1_600_000);
    big.set(JPEG);
    assert.equal((await handleMediaApi("/api/media", post(big), staff, db))?.status, 413);
  });
});

describe("article body formatting", () => {
  test("paragraphs, subheadings, bullets, quotes and photos", () => {
    const blocks = articleBlocks("One\ntwo.\n\n## Heading\n\n- a\n- b\n\n> Quote\n\n![Photo caption](/images/uploads/a.jpg)\n\n![At the range](/images/uploads/b.jpg)\nAfter.");
    assert.deepEqual(blocks, [
      { type: "p", text: "One two." },
      { type: "h2", text: "Heading" },
      { type: "list", items: ["a", "b"] },
      { type: "quote", text: "Quote" },
      { type: "photo", src: "/images/uploads/a.jpg", caption: "" },
      { type: "photo", src: "/images/uploads/b.jpg", caption: "At the range" },
      { type: "p", text: "After." },
    ]);
  });

  test("unsafe photo addresses never become images", () => {
    assert.deepEqual(articleBlocks("![x](http://evil.example/a.jpg)"), []);
    assert.ok(!articleBlocks("![x](javascript:alert)").some((block) => block.type === "photo"));
    assert.ok(!articleBlocks("![x](/images/../secret.jpg)").some((block) => block.type === "photo"));
  });
});

function photoStream(stall = false) {
  let pulls = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      pulls++;
      if (stall) return;
      if (pulls === 1) controller.enqueue(new Uint8Array(1_400_000));
      else if (pulls < 4) controller.enqueue(new Uint8Array([1]));
      else controller.close();
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  return { body, stats: () => [pulls, cancelled, body.locked] };
}

test("media stops over-budget direct and simulated Drive streams without a partial write", async t => {
  const db = await mediaDb();
  const direct = photoStream();
  const request = new Request(ORIGIN + "/api/media", { method: "POST", body: direct.body, duplex: "half", headers: { "content-length": "1" } });
  const result = await handleMediaApi("/api/media", request, staff, db);
  const drive = photoStream();
  t.mock.method(globalThis, "fetch", async () => new Response(drive.body));
  const path = "/api/media/import-drive";
  const imported = await handleMediaApi(path, new Request(ORIGIN + path, {
    method: "POST", body: JSON.stringify({ fileId: "local-fixture-never-fetched" }),
  }), staff, db);
  assert.equal(result.status, 413);
  assert.equal(imported.status, 413);
  assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_media").get().n, 0);
  for (const stream of [direct, drive]) assert.deepEqual(stream.stats(), [2, true, false]);
});

test("stalled media reads cancel at the deadline without storing data", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = await mediaDb();
  const stream = photoStream(true);
  const request = new Request(ORIGIN + "/api/media", { method: "POST", body: stream.body, duplex: "half" });
  const pending = handleMediaApi("/api/media", request, staff, db);
  await new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(30_000);
  const result = await Promise.race([pending, new Promise(resolve => setImmediate(() => resolve(null)))]);
  assert.equal(result?.status, 408);
  assert.deepEqual(stream.stats(), [1, true, false]);
  assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_media").get().n, 0);
});

test("staff media keeps filename metadata out of URLs", async () => {
  const db = await mediaDb();
  const request = post(JPEG);
  request.headers.set("x-upload-name", encodeURIComponent("Café fixture.jpg"));
  const result = await handleMediaApi("/api/media", request, staff, db);
  assert.equal(result.status, 201);
  assert.equal(db.raw.prepare("SELECT original_name FROM cn_media").get().original_name, "Café fixture.jpg");
  assert.doesNotMatch(await result.text(), /fixture/);
});

test("media rejects malformed metadata and pre-aborted reads without a partial insert", async () => {
  const db = await mediaDb();
  const path = "/api/media/import-drive";
  for (const [body, expected] of [["{", 400], [" ".repeat(16_385), 413]]) {
    const response = await handleMediaApi(path, new Request(ORIGIN + path, { method: "POST", body }), staff, db);
    assert.equal(response.status, expected);
  }
  const controller = new AbortController();
  controller.abort();
  const stream = photoStream(true);
  const request = new Request(ORIGIN + "/api/media", { method: "POST", body: stream.body, duplex: "half", signal: controller.signal });
  assert.equal((await handleMediaApi("/api/media", request, staff, db)).status, 408);
  assert.deepEqual(stream.stats(), [0, true, false]);
  assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_media").get().n, 0);
});

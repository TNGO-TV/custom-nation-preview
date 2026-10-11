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

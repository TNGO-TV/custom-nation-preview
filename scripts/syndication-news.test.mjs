import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleSyndicationApi } from "../server/syndication-api.ts";
import { handleCmsV2Api } from "../server/cms-v2.ts";
import { extractGoogleDriveFileId } from "../src/lib/cms-v2-types.ts";

describe("News syndication feeds & Media Drive URL parser", () => {
  const staff = { name: "Jonathan", email: "jonathan@customnation.co.za" };

  it("extracts valid Google Drive file IDs and rejects invalid URLs", () => {
    assert.equal(
      extractGoogleDriveFileId("https://drive.google.com/file/d/1xeyUAHKFJNeN8pY3HZ8fqsqZIhlrzabQ/view?usp=sharing"),
      "1xeyUAHKFJNeN8pY3HZ8fqsqZIhlrzabQ",
    );
    assert.equal(
      extractGoogleDriveFileId("https://drive.google.com/open?id=1M4PrQwyajNYWkAo-cK-S_L4H4fF4kE7O"),
      "1M4PrQwyajNYWkAo-cK-S_L4H4fF4kE7O",
    );
    assert.equal(extractGoogleDriveFileId("https://evil.example.com/foo.jpg"), null);
  });

  it("serves JSON and RSS 2.0 syndication feeds filtered by partner with canonical customnation.co.za URLs", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    await handleCmsV2Api(
      "/api/cms/v2/save",
      new Request("https://customnation.co.za/api/cms/v2/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "news",
          slug: "friday-roundup",
          title: "Friday Match Roundup",
          content: {
            slug: "friday-roundup",
            name: "Friday Match Roundup",
            summary: "Weekend competition line-up across SA.",
            body: ["Cape Town and Gauteng PRS matches this Saturday."],
            publishedAt: "2026-12-06T08:00:00Z",
            syndication: ["tngo", "ammosync"],
          },
        }),
      }),
      staff,
      db,
    );
    await handleCmsV2Api(
      "/api/cms/v2/publish",
      new Request("https://customnation.co.za/api/cms/v2/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "news", slug: "friday-roundup" }),
      }),
      staff,
      db,
    );

    const tngoRes = await handleSyndicationApi("/api/syndication/news.json", new Request("https://customnation.co.za/api/syndication/news.json?partner=tngo"), db);
    assert.equal(tngoRes.status, 200);
    const tngoData = await tngoRes.json();
    assert.equal(tngoData.articles.length, 1);
    assert.equal(tngoData.articles[0].canonicalUrl, "https://customnation.co.za/news/friday-roundup");

    const shotRes = await handleSyndicationApi("/api/syndication/news.json", new Request("https://customnation.co.za/api/syndication/news.json?partner=shotbonus"), db);
    const shotData = await shotRes.json();
    assert.equal(shotData.articles.length, 0);

    const rssRes = await handleSyndicationApi("/api/syndication/news.xml", new Request("https://customnation.co.za/api/syndication/news.xml?partner=ammosync"), db);
    assert.equal(rssRes.status, 200);
    const xml = await rssRes.text();
    assert.match(xml, /<rss version="2\.0"/);
    assert.match(xml, /https:\/\/customnation\.co\.za\/news\/friday-roundup/);
  });
});

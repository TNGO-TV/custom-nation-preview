import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import {
  handleCmsV2Api,
  loadPublishedCmsBundle,
  promoteDueScheduledDocuments,
  syncNotionArticleToCmsV2,
} from "../server/cms-v2.ts";

describe("CMS v2 engine (draft/publish/schedule/rollback/guardrails/Notion safety)", () => {
  const staff = { name: "Jonathan", email: "jonathan@customnation.co.za" };

  async function api(db, path, method = "GET", body, actor = staff) {
    const init = { method, headers: { "content-type": "application/json" } };
    if (body !== undefined) init.body = JSON.stringify(body);
    return handleCmsV2Api(path, new Request(`https://customnation.co.za${path}`, init), actor, db);
  }

  it("keeps drafts private until published, publishes immediately, and rolls back cleanly to prior revision", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);

    const save1 = await api(db, "/api/cms/v2/save", "POST", {
      kind: "homepage",
      slug: "home",
      title: "Homepage",
      content: { heroTitle: "CUSTOM NATION.", lede: "Rooted in South Africa.", heroImage: "/images/heroes/home-hero-mountain.jpg" },
    });
    assert.equal(save1.status, 200);

    // Draft is NOT in public bundle, IS in staff preview bundle
    const pubBefore = await loadPublishedCmsBundle(db);
    assert.equal(pubBefore.homepage, null);
    const previewBefore = await loadPublishedCmsBundle(db, { previewDrafts: true });
    assert.equal(previewBefore.homepage.heroTitle, "CUSTOM NATION.");

    // Publish
    const pub1 = await api(db, "/api/cms/v2/publish", "POST", { kind: "homepage", slug: "home" });
    assert.equal(pub1.status, 200);
    const pubAfter = await loadPublishedCmsBundle(db);
    assert.equal(pubAfter.homepage.heroTitle, "CUSTOM NATION.");

    // Save rev 2 & publish
    await api(db, "/api/cms/v2/save", "POST", {
      kind: "homepage",
      slug: "home",
      title: "Homepage",
      content: { heroTitle: "NEW HEADLINE.", lede: "Updated lede.", heroImage: "/images/heroes/home-hero-mountain.jpg" },
    });
    await api(db, "/api/cms/v2/publish", "POST", { kind: "homepage", slug: "home" });
    assert.equal((await loadPublishedCmsBundle(db)).homepage.heroTitle, "NEW HEADLINE.");

    // Roll back to revision 1
    const rb = await api(db, "/api/cms/v2/rollback", "POST", { kind: "homepage", slug: "home", revision: 1 });
    assert.equal(rb.status, 200);
    await api(db, "/api/cms/v2/publish", "POST", { kind: "homepage", slug: "home" });
    assert.equal((await loadPublishedCmsBundle(db)).homepage.heroTitle, "CUSTOM NATION.");
  });

  it("enforces owner guardrails: rejects banned copy, Grayboe Eagle, and product photos in hero slots; warns on duplicate page image and white-bg product photo", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    const now = new Date().toISOString();
    await db
      .prepare(
        "INSERT INTO cn_media (id, content_type, data_base64, size, original_name, uploaded_by, created_at, alt_text, category, has_white_bg) VALUES (?, 'image/jpeg', 'AA==', 2, 'rifle.jpg', 'staff@cn', ?, 'Rifle', 'product', 1)",
      )
      .bind("11111111-1111-4111-8111-111111111111", now)
      .run();

    // Banned copy rejected
    const badCopy = await api(db, "/api/cms/v2/save", "POST", {
      kind: "brand",
      slug: "grayboe",
      title: "Grayboe",
      content: { name: "Grayboe", intro: "Featuring the Grayboe Eagle stock — Price on request" },
    });
    assert.equal(badCopy.status, 400);

    // Product image in hero slot rejected
    const badHero = await api(db, "/api/cms/v2/save", "POST", {
      kind: "homepage",
      slug: "home",
      title: "Homepage",
      content: { heroTitle: "Hero", heroImage: "/images/uploads/11111111-1111-4111-8111-111111111111.jpg" },
    });
    assert.equal(badHero.status, 400);

    // Same lifestyle photo on two different pages triggers duplicate warning; white-bg product photo on panel triggers white-bg warning
    const ok1 = await api(db, "/api/cms/v2/save", "POST", {
      kind: "brand",
      slug: "mdt",
      title: "MDT",
      content: { name: "MDT", heroImage: "/images/heroes/mdt-field.jpg", slides: [{ src: "/images/uploads/11111111-1111-4111-8111-111111111111.jpg", alt: "Chassis" }] },
    });
    assert.equal(ok1.status, 200);
    const body1 = await ok1.json();
    assert.ok(body1.warnings.some((w) => /white background/i.test(w)));

    const ok2 = await api(db, "/api/cms/v2/save", "POST", {
      kind: "brand",
      slug: "hardy",
      title: "Hardy",
      content: { name: "Hardy", heroImage: "/images/heroes/mdt-field.jpg" },
    });
    assert.equal(ok2.status, 200);
    const body2 = await ok2.json();
    assert.ok(body2.warnings.some((w) => /already used on another page/i.test(w)));
  });

  it("auto-promotes scheduled news articles when scheduled_at <= now and protects manual CMS edits from Notion overwrites", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    const pastIso = new Date(Date.now() - 60_000).toISOString();

    await api(db, "/api/cms/v2/save", "POST", {
      kind: "news",
      slug: "monday-story-1",
      title: "Monday Match Report",
      content: { slug: "monday-story-1", name: "Monday Match Report", summary: "Weekend PRS results.", body: ["Great shooting."], syndication: ["tngo", "shotbonus"] },
    });
    const sched = await api(db, "/api/cms/v2/schedule", "POST", {
      kind: "news",
      slug: "monday-story-1",
      scheduledAt: pastIso,
    });
    assert.equal(sched.status, 200);

    const promoted = await promoteDueScheduledDocuments(db);
    assert.equal(promoted, 1);
    const bundle = await loadPublishedCmsBundle(db);
    assert.ok(bundle.news.some((a) => a.slug === "monday-story-1"));

    // Notion sync must NOT overwrite an article edited manually in CMS (cms_edited = 1)
    const skipped = await syncNotionArticleToCmsV2(db, {
      slug: "monday-story-1",
      name: "Notion Overwrite Attempt",
      summary: "Should be skipped",
      body: ["Nope"],
    });
    assert.equal(skipped.action, "skipped_cms_edited");
    assert.equal((await loadPublishedCmsBundle(db)).news[0].name, "Monday Match Report");

    // Brand-new Notion article imports cleanly
    const imported = await syncNotionArticleToCmsV2(db, {
      slug: "notion-fresh-story",
      name: "Fresh Notion Story",
      summary: "Imported cleanly",
      body: ["Hello from Notion"],
    });
    assert.equal(imported.action, "imported");
    assert.ok((await loadPublishedCmsBundle(db)).news.some((a) => a.slug === "notion-fresh-story"));
  });
});

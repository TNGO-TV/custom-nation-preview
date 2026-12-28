import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boundedJson, discardRequestBody } from "./cms-store.ts";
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

  it("accepts one article writer per revision and preserves the winning media and history", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    const save = (name, expectedRevision) => api(db, "/api/cms/v2/save", "POST", {
      kind: "news", slug: "fixture", expectedRevision, title: name,
      content: { name, body: [name], heroImage: "/images/" + name + ".jpg" },
    });
    assert.equal((await save("initial", 0)).status, 200);
    const results = await Promise.all([save("first", 1), save("second", 1)]);
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const winner = (await results.find(r => r.ok).json()).document;
    assert.equal(winner.revision, 2);
    for (const revision of [undefined, 0, 1]) assert.equal((await save("stale", revision)).status, 409);
    const history = db.raw.prepare("SELECT revision, snapshot_json FROM cms_revisions ORDER BY revision").all();
    assert.deepEqual(history.map(r => r.revision), [1, 2]);
    assert.deepEqual(JSON.parse(history[1].snapshot_json), winner.draft);
    assert.deepEqual(db.raw.prepare("SELECT media_src FROM cms_media_usage").all().map(r => r.media_src), [winner.draft.heroImage]);
    assert.equal((await save("reconciled", 2)).status, 200);
  });

  it("rolls back the article draft and media when its history write fails", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    db.raw.exec("CREATE TRIGGER unavailable BEFORE INSERT ON cms_revisions BEGIN SELECT RAISE(ABORT, 'unavailable'); END");
    const result = await api(db, "/api/cms/v2/save", "POST", {
      kind: "news", slug: "fixture", expectedRevision: 0, content: { name: "Example", heroImage: "/images/example.jpg" },
    });
    assert.equal(result.status, 500);
    for (const table of ["cms_documents", "cms_revisions", "cms_media_usage"]) {
      assert.equal(db.raw.prepare("SELECT count(*) n FROM " + table).get().n, 0);
    }
  });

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

  it("promotes scheduled news articles via cron when due (not on public reads) and protects manual CMS edits from Notion overwrites", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    const futureIso = new Date(Date.now() + 60 * 60_000).toISOString();
    const afterFutureIso = new Date(Date.now() + 2 * 60 * 60_000).toISOString();

    await api(db, "/api/cms/v2/save", "POST", {
      kind: "news",
      slug: "monday-story-1",
      title: "Monday Match Report",
      content: { slug: "monday-story-1", name: "Monday Match Report", summary: "Weekend PRS results.", body: ["Great shooting."], syndication: ["tngo", "shotbonus"] },
    });
    const sched = await api(db, "/api/cms/v2/schedule", "POST", {
      kind: "news",
      slug: "monday-story-1",
      scheduledAt: futureIso,
    });
    assert.equal(sched.status, 200);

    // Public read stays strictly read-only and does NOT promote a future-scheduled item
    const beforeBundle = await loadPublishedCmsBundle(db);
    assert.ok(!beforeBundle.news.some((a) => a.slug === "monday-story-1"));

    // Cron trigger promotes once scheduled_at <= now
    const promoted = await promoteDueScheduledDocuments(db, afterFutureIso);
    assert.equal(promoted, 1);
    const bundle = await loadPublishedCmsBundle(db);
    assert.ok(bundle.news.some((a) => a.slug === "monday-story-1"));

    // Scheduling a timestamp already in the past promotes immediately inside the Operations Schedule action
    await api(db, "/api/cms/v2/save", "POST", {
      kind: "news",
      slug: "already-due-story",
      title: "Already Due Story",
      content: { slug: "already-due-story", name: "Already Due Story", summary: "Immediate.", body: ["Published now."] },
    });
    const pastSched = await api(db, "/api/cms/v2/schedule", "POST", {
      kind: "news",
      slug: "already-due-story",
      scheduledAt: new Date(Date.now() - 60_000).toISOString(),
    });
    assert.equal(pastSched.status, 200);
    assert.equal((await pastSched.json()).document.status, "published");

    // Notion sync must NOT overwrite an article edited manually in CMS (cms_edited = 1)
    const skipped = await syncNotionArticleToCmsV2(db, {
      slug: "monday-story-1",
      name: "Notion Overwrite Attempt",
      summary: "Should be skipped",
      body: ["Nope"],
    });
    assert.equal(skipped.action, "skipped_cms_edited");
    assert.ok((await loadPublishedCmsBundle(db)).news.some((a) => a.slug === "monday-story-1" && a.name === "Monday Match Report"));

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

  it("loadPublishedCmsBundle runs ONLY a single read-only SELECT (zero DDL, zero writes)", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);

    const executed = [];
    const spyingDb = {
      ...db,
      prepare(sql) {
        executed.push(String(sql).trim());
        return db.prepare(sql);
      },
    };

    const bundle = await loadPublishedCmsBundle(spyingDb);
    assert.equal(executed.length, 1, `expected exactly 1 SELECT query, saw: ${executed.join(" | ")}`);
    assert.match(executed[0], /^SELECT\b/i);
    assert.ok(!executed.some((q) => /\b(CREATE|ALTER|INSERT|UPDATE|DELETE|PRAGMA)\b/i.test(q)));
    assert.deepEqual(bundle.news, []);

    // Even on a brand-new unmigrated DB without cms_documents, public load fails safe without running DDL
    const bareExecuted = [];
    const bare = sqliteD1();
    const bareSpy = {
      ...bare,
      prepare(sql) {
        bareExecuted.push(String(sql).trim());
        return bare.prepare(sql);
      },
    };
    const emptyBundle = await loadPublishedCmsBundle(bareSpy);
    assert.equal(bareExecuted.length, 1);
    assert.match(bareExecuted[0], /^SELECT\b/i);
    assert.deepEqual(emptyBundle.news, []);
  });
});

describe("CMS body limits before persistence", () => {
  const save = request => handleCmsV2Api("/api/cms/v2/save", request,
    { name: "Fixture", email: "fixture@example.invalid" }, null);
  const post = body => new Request("https://example.invalid/api/cms/v2/save", {
    method: "POST", duplex: "half", headers: { "content-type": "application/json" }, body,
  });

  it("cancels an unknown-length oversized stream before the next chunk", async () => {
    let pulls = 0, cancelled = false;
    const request = post(new ReadableStream({
      pull(controller) {
        if (++pulls === 1) controller.enqueue(new Uint8Array(1_500_001));
        else controller.close();
      },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 }));
    assert.equal((await save(request)).status, 413);
    assert.equal(pulls, 1);
    assert.equal(cancelled, true);
    assert.equal(request.body.locked, false);
  });

  it("preserves the editor character cap and rejects malformed JSON before storage", async () => {
    const exact = JSON.stringify({ text: "界".repeat(500_000 - JSON.stringify({ text: "" }).length) });
    assert.equal((await save(post(exact))).status, 400); // Missing kind, within budget.
    assert.equal((await save(post(exact + " "))).status, 413);
    assert.equal((await save(post("{"))).status, 400);
    assert.equal((await save(post(new Uint8Array([255])))).status, 400);
  });

  for (const [name, read] of Object.entries({
    editor: async request => assert.equal((await save(request)).status, 408),
    legacy: request => assert.rejects(boundedJson(request), { status: 408 }),
    discard: discardRequestBody,
  })) {
    it(name + " releases stalled input at the deadline", async t => {
      t.mock.timers.enable({ apis: ["setTimeout"] });
      let cancelled = false;
      const request = post(new ReadableStream({ cancel() { cancelled = true; } }));
      const done = read(request);
      t.mock.timers.tick(10_000);
      assert.equal(cancelled, true);
      await done;
      assert.equal(request.body.locked, false);
    });
  }
});

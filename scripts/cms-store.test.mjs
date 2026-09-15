import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import {
  readWorkspace,
  readPublished,
  mutateContent,
  boundedJson,
} from "./cms-store.ts";
import { safeMedia, parseContent } from "./cms-schema.ts";

const article = (name = "Synthetic article") => ({
  slug: "synthetic-article",
  name,
  description: "Synthetic test content",
  body: "No customer information.",
  publishedAt: "2026-09-15",
});

test("D1 editorial: atomic revisions, privacy, publication overrides, persistence and audit", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "cn-cms-store-"));
  const configPath = join(dir, "wrangler.json");
  writeFileSync(
    configPath,
    JSON.stringify({
      name: "cms-isolated-test",
      compatibility_date: "2026-09-14",
      d1_databases: [
        {
          binding: "DB",
          database_name: "cms-test",
          database_id: "00000000-0000-0000-0000-000000000001",
        },
      ],
    }),
  );
  const options = { configPath, persist: { path: join(dir, "state") } };
  let proxy = await getPlatformProxy(options);
  t.after(async () => {
    await proxy.dispose();
    rmSync(dir, { recursive: true, force: true });
  });
  let db = proxy.env.DB;
  await db.batch(
    unstable_splitSqlQuery(
      readFileSync("migrations/cms/0001_editorial.sql", "utf8"),
    ).map((sql) => db.prepare(sql)),
  );
  const draft = article();
  const seeds = [
    { kind: "article", slug: draft.slug, draft, published: draft },
  ];
  const request = {
    action: "save",
    kind: "article",
    slug: draft.slug,
    revision: 0,
    content: article("Private draft"),
  };
  await t.test(
    "save preserves published source; returns existing editor shape",
    async () => {
      assert.deepEqual(
        await mutateContent(db, seeds, request, "editor@example.test"),
        { ok: true, revision: 1 },
      );
      assert.equal(
        (await readPublished(db, seeds))[0].content.name,
        draft.name,
      );
      const [row] = await readWorkspace(db, seeds);
      assert.equal(row.draft.name, "Private draft");
      assert.equal(row.visible, true);
      assert.equal(row.hasDraft, true);
      assert.equal(row.updatedBy, "editor@example.test");
    },
  );
  await t.test("restart retains draft and attribution", async () => {
    await proxy.dispose();
    proxy = await getPlatformProxy(options);
    db = proxy.env.DB;
    assert.equal((await readWorkspace(db, seeds))[0].revision, 1);
  });
  await t.test(
    "publish/unpublish override source; no draft or identity in public projection",
    async () => {
      await mutateContent(
        db,
        seeds,
        { ...request, content: undefined, action: "publish", revision: 1 },
        "publisher@example.test",
      );
      const publicRows = await readPublished(db, seeds);
      assert.deepEqual(Object.keys(publicRows[0]).sort(), [
        "content",
        "kind",
        "slug",
      ]);
      assert.equal(publicRows[0].content.name, "Private draft");
      await mutateContent(
        db,
        seeds,
        { action: "unpublish", kind: "article", slug: draft.slug, revision: 2 },
        "publisher@example.test",
      );
      assert.deepEqual(await readPublished(db, seeds), []);
      await mutateContent(
        db,
        seeds,
        { ...request, revision: 3, content: article("Another private draft") },
        "editor@example.test",
      );
      assert.deepEqual(await readPublished(db, seeds), []);
    },
  );
  await t.test(
    "simultaneous saves conflict instead of losing a write",
    async () => {
      const writes = await Promise.allSettled([
        mutateContent(
          db,
          seeds,
          { ...request, revision: 4 },
          "one@example.test",
        ),
        mutateContent(
          db,
          seeds,
          { ...request, revision: 4 },
          "two@example.test",
        ),
      ]);
      assert.equal(writes.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(
        writes.find((r) => r.status === "rejected").reason.status,
        409,
      );
      assert.equal(
        (
          await db
            .prepare("SELECT count(*) AS n FROM cn_editorial_events")
            .first()
        ).n,
        5,
      );
    },
  );
  await t.test(
    "new slugs never expose drafts and cannot be recreated by stale revision zero",
    async () => {
      const content = { ...article(), slug: "new-article" };
      await mutateContent(
        db,
        seeds,
        { ...request, slug: content.slug, content },
        "editor@example.test",
      );
      assert.deepEqual(await readPublished(db, seeds), []);
      await assert.rejects(
        () =>
          mutateContent(
            db,
            seeds,
            { ...request, slug: content.slug, content },
            "other@example.test",
          ),
        { status: 409 },
      );
    },
  );
  await t.test("audit failure rolls back the content update", async () => {
    await db
      .prepare(
        "INSERT INTO cn_editorial_events(kind,slug,revision,action,actor,created_at) VALUES ('article','synthetic-article',6,'test','test','test')",
      )
      .run();
    await assert.rejects(() =>
      mutateContent(
        db,
        seeds,
        { ...request, revision: 5, content: article("Must roll back") },
        "editor@example.test",
      ),
    );
    const row = await db
      .prepare(
        "SELECT revision,draft_json FROM cn_editorial_records WHERE slug='synthetic-article'",
      )
      .first();
    assert.equal(row.revision, 5);
    assert.doesNotMatch(row.draft_json, /Must roll back/);
  });
  await t.test("unsupported scope and malformed input rejected", async () => {
    for (const input of [
      { ...request, kind: "configurator-option" },
      { ...request, revision: -1 },
      { ...request, slug: "../bad" },
      { ...request, content: { ...article(), secret: "forbidden" } },
      { ...request, content: { ...article(), publishedAt: "2026-02-31" } },
      { ...request, content: { ...article(), slug: "wrong" } },
    ]) {
      await assert.rejects(
        () => mutateContent(db, seeds, input, "editor@example.test"),
        { status: 400 },
      );
    }
  });
  await t.test(
    "reviewed editorial import escapes text and never overwrites existing edits",
    async () => {
      const content = {
        ...article("Editor's reviewed article"),
        slug: "reviewed-import",
      };
      const input = join(dir, "reviewed.json"),
        output = join(dir, "reviewed.sql");
      writeFileSync(
        input,
        JSON.stringify({
          records: [
            {
              kind: "article",
              slug: content.slug,
              draft: content,
              published: null,
            },
            { kind: "configurator-option" },
          ],
        }),
      );
      execFileSync(process.execPath, [
        resolve("scripts/cms-import.mjs"),
        input,
        output,
      ]);
      const statements = unstable_splitSqlQuery(readFileSync(output, "utf8"));
      await db.batch(statements.map((sql) => db.prepare(sql)));
      await mutateContent(
        db,
        [],
        {
          action: "save",
          kind: "article",
          slug: content.slug,
          revision: 1,
          content: { ...content, name: "Later staff edit" },
        },
        "editor@example.test",
      );
      await db.batch(statements.map((sql) => db.prepare(sql)));
      const record = (await readWorkspace(db, [])).find(
        (r) => r.slug === content.slug,
      );
      assert.equal(record.draft.name, "Later staff edit");
      assert.equal(record.revision, 2);
      assert.equal(record.visible, false);
    },
  );
});

test("media accepts local assets/HTTPS and rejects unsafe paths", () => {
  for (const value of [
    "/images/brand-logo.svg",
    "https://images.example.test/image.png",
    "",
  ])
    assert.equal(safeMedia(value), true, value);
  for (const value of [
    "//evil.test/image",
    "javascript:alert(1)",
    "http://evil.test/image",
    "https://user:pass@example.test/image",
    "/api/content",
    "/images/../data/secret",
    "/images/%2e%2e/x",
    "/images/\\evil",
    "/images/bad%zz",
  ])
    assert.equal(safeMedia(value), false, value);
});
test("request size and JSON validation are bounded including streamed bodies", async () => {
  const request = (body, headers = { "content-type": "application/json" }) =>
    new Request("https://example.test/api/content", {
      method: "POST",
      headers,
      body,
    });
  await assert.rejects(() => boundedJson(request("no")), { status: 400 });
  await assert.rejects(() => boundedJson(request("{}", {})), { status: 415 });
  await assert.rejects(() => boundedJson(request("x".repeat(128 * 1024 + 1))), {
    status: 413,
  });
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode("x".repeat(128 * 1024 + 1)));
      c.close();
    },
  });
  await assert.rejects(
    () =>
      boundedJson(
        new Request("https://example.test", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: stream,
          duplex: "half",
        }),
      ),
    { status: 413 },
  );
  assert.deepEqual(await boundedJson(request('{"ok":true}')), { ok: true });
});
test("editorial seed shapes validate without importing transactional kinds", () => {
  const { records } = JSON.parse(readFileSync("data/cms-seed.json", "utf8"));
  for (const row of records.filter((r) =>
    ["brand", "collection", "article", "page"].includes(r.kind),
  )) {
    parseContent(row.kind, row.slug, row.draft);
    if (row.published) parseContent(row.kind, row.slug, row.published);
  }
});

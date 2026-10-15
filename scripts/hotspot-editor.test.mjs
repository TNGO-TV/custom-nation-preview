import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import { editorialSeeds } from "../server/editorial.ts";
import { asPublishedHotspotBanners, withSeedPins } from "../src/lib/hotspot-banner.ts";
import { mutateContent, readPublished, readWorkspace } from "./cms-store.ts";

const banner = (pins) => ({
  slug: "grayboe-hotspot",
  name: "Grayboe",
  artwork: "/images/hotspots/grayboe-hotspot.jpg",
  width: 1600,
  height: 500,
  active: true,
  sortOrder: 20,
  pins,
});

test("Operations lists the built-in hotspot banners and publish replaces only that banner", async (t) => {
  const seeds = editorialSeeds();
  const hotspots = seeds.filter((seed) => seed.kind === "hotspot-banner");
  assert.ok(hotspots.length >= 5);
  for (const slug of ["grayboe-hotspot", "american-rifle-company-hotspot", "mdt-hnt26-hotspot", "mdt-acc-elite-hotspot", "mdt-acc-premier-hotspot"]) {
    const seed = hotspots.find((item) => item.slug === slug);
    assert.ok(seed?.published?.pins?.length, slug);
  }

  const dir = mkdtempSync(join(tmpdir(), "cn-hotspot-editor-"));
  const configPath = join(dir, "wrangler.json");
  writeFileSync(
    configPath,
    JSON.stringify({
      name: "hotspot-editor-test",
      compatibility_date: "2026-09-14",
      d1_databases: [{ binding: "DB", database_name: "hotspot-test", database_id: "00000000-0000-0000-0000-000000000001" }],
    }),
  );
  const proxy = await getPlatformProxy({ configPath, persist: { path: join(dir, "state") } });
  t.after(async () => {
    await proxy.dispose();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = proxy.env.DB;
  for (const file of ["migrations/cms/0001_editorial.sql", "migrations/cms/0004_hotspot_banner.sql"]) {
    await db.batch(unstable_splitSqlQuery(readFileSync(file, "utf8")).map((sql) => db.prepare(sql)));
  }

  const opened = await readWorkspace(db, seeds);
  const grayboe = opened.find((row) => row.kind === "hotspot-banner" && row.slug === "grayboe-hotspot");
  assert.equal(grayboe.revision, 0);
  assert.equal(grayboe.visible, true);
  const originalName = grayboe.draft.pins[0].name;

  const moved = banner([{ ...grayboe.draft.pins[0], x: 22, y: 40, name: "TEST HOTSPOT DO NOT KEEP" }, ...grayboe.draft.pins.slice(1)]);
  const saved = await mutateContent(
    db,
    seeds,
    { action: "save", kind: "hotspot-banner", slug: "grayboe-hotspot", revision: 0, content: moved },
    "editor@example.test",
  );
  assert.equal(saved.revision, 1);
  const stillPublished = asPublishedHotspotBanners(
    (await readPublished(db, seeds)).filter((row) => row.kind === "hotspot-banner").map((row) => row.content),
  );
  assert.equal(stillPublished.find((item) => item.slug === "grayboe-hotspot").pins[0].name, originalName);

  const published = await mutateContent(
    db,
    seeds,
    { action: "publish", kind: "hotspot-banner", slug: "grayboe-hotspot", revision: 1 },
    "editor@example.test",
  );
  const live = withSeedPins(
    asPublishedHotspotBanners((await readPublished(db, seeds)).filter((row) => row.kind === "hotspot-banner").map((row) => row.content)),
  );
  const pin = live.find((item) => item.slug === "grayboe-hotspot").pins[0];
  assert.equal(pin.name, "TEST HOTSPOT DO NOT KEEP");
  assert.equal(pin.x, 22);
  assert.equal(published.revision, 2);

  await mutateContent(
    db,
    seeds,
    { action: "unpublish", kind: "hotspot-banner", slug: "grayboe-hotspot", revision: 2 },
    "editor@example.test",
  );
  const after = await readPublished(db, seeds);
  assert.equal(after.some((row) => row.kind === "hotspot-banner" && row.slug === "grayboe-hotspot"), false);
});

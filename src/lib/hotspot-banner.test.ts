import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseContent } from "../../scripts/cms-schema.ts";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  HOTSPOT_BANNER_HEIGHT,
  HOTSPOT_BANNER_WIDTH,
  SALES_HOTSPOT_SLOTS,
  asHotspotBanner,
  asPublishedHotspotBanners,
  hotspotBannersFor,
  staticHotspotBanners,
  withSeedPins,
} from "./hotspot-banner.ts";

const banner = {
  slug: "home-promo",
  name: "Home promo",
  artwork: "/images/brands/mdt/hero.jpg",
  width: 1600,
  height: 500,
  active: true,
  sortOrder: 10,
  pins: [
    {
      id: "chassis",
      x: 42.5,
      y: 60,
      name: "ACC Elite",
      price: "R 18 000",
      href: "/brands/mdt",
      image: "",
    },
  ],
};

test("hotspot banner canvas is only 1600x500", () => {
  assert.equal(COMING_SOON_ONLY, false);
  assert.equal(HOTSPOT_BANNER_WIDTH, 1600);
  assert.equal(HOTSPOT_BANNER_HEIGHT, 500);
  const saved = parseContent("hotspot-banner", "home-promo", banner);
  assert.equal("width" in saved && saved.width, 1600);
  assert.equal("height" in saved && saved.height, 500);
  assert.throws(() => parseContent("hotspot-banner", "home-promo", { ...banner, width: 1200 }));
  assert.throws(() => parseContent("hotspot-banner", "home-promo", { ...banner, height: 400 }));
  assert.equal(asHotspotBanner({ ...banner, width: 1920, height: 600 }), null);
  assert.equal(asPublishedHotspotBanners([{ ...banner, active: false }]).length, 0);
  assert.equal(asPublishedHotspotBanners([{ ...banner, artwork: "" }]).length, 0);
  assert.equal(asPublishedHotspotBanners([banner])[0]?.pins[0]?.name, "ACC Elite");
});

test("sale page reserves five 1600x500 hotspot slots", () => {
  assert.equal(COMING_SOON_ONLY, false);
  assert.equal(SALES_HOTSPOT_SLOTS, 5);
  const sale = readFileSync(new URL("../routes/sale.tsx", import.meta.url), "utf8");
  const view = readFileSync(new URL("../components/hotspot-banner.tsx", import.meta.url), "utf8");
  assert.match(sale, /SalesHotspotSlots/);
  assert.match(view, /SALES_HOTSPOT_SLOTS/);
  assert.match(view, /1600/);
  assert.doesNotMatch(sale, /add to cart|cart/i);
});

test("the public page overlays published banners and the seed file is not rewritten on save", () => {
  const hook = readFileSync(new URL("./use-published-content.ts", import.meta.url), "utf8");
  const plugin = readFileSync(new URL("../../scripts/cms-api-plugin.mjs", import.meta.url), "utf8");
  const editorial = readFileSync(new URL("../../server/editorial.ts", import.meta.url), "utf8");
  assert.match(hook, /\/api\/public\/content/);
  assert.match(editorial, /hotspot-banner/);
  assert.match(plugin, /mergedHotspotBanners/);
  assert.doesNotMatch(plugin, /writeJson\(join\(process\.cwd\(\), "src\/lib\/hotspot-banner-data\.json"\)/);
});

test("seed hotspot banners carry pins, and bare published banners keep them", () => {
  const seeds = staticHotspotBanners();
  for (const slug of ["mdt-hnt26-hotspot", "grayboe-hotspot", "american-rifle-company-hotspot", "mdt-acc-elite-hotspot", "mdt-acc-premier-hotspot"]) {
    const seed = seeds.find((b) => b.slug === slug);
    assert.ok(seed, `${slug} seed exists`);
    assert.ok(seed.pins.length > 0, `${slug} seed has pins`);
  }
  const bare = asPublishedHotspotBanners([{ ...banner, slug: "grayboe-hotspot", pins: [] }]);
  assert.equal(bare[0]?.pins.length, 0);
  const filled = withSeedPins(bare, seeds);
  assert.deepEqual(filled[0]?.pins, seeds.find((b) => b.slug === "grayboe-hotspot")?.pins);
  const own = asPublishedHotspotBanners([{ ...banner, slug: "grayboe-hotspot" }]);
  assert.equal(withSeedPins(own, seeds)[0]?.pins[0]?.name, "ACC Elite");
  const unknown = asPublishedHotspotBanners([{ ...banner, slug: "not-seeded", pins: [] }]);
  assert.equal(withSeedPins(unknown, seeds)[0]?.pins.length, 0);
  const forPage = hotspotBannersFor(["mdt-acc-elite-hotspot", "mdt-hnt26-hotspot"], [], seeds);
  assert.deepEqual(forPage.map((b) => b.slug), ["mdt-acc-elite-hotspot", "mdt-hnt26-hotspot"]);
  assert.ok(forPage.every((b) => b.pins.length > 0));
});

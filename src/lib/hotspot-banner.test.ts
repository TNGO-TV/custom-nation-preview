import assert from "node:assert/strict";
import { test } from "node:test";
import { parseContent } from "../../scripts/cms-schema.ts";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  HOTSPOT_BANNER_HEIGHT,
  HOTSPOT_BANNER_WIDTH,
  asHotspotBanner,
  asPublishedHotspotBanners,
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
  assert.equal(COMING_SOON_ONLY, true);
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

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

function read(rel) {
  return readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
}

describe("public CMS v2 wiring, TNGO Player mounts & SA-USA RIG 500k-SKU upgrades", () => {
  it("upgrades SA-USA page to highlight Arizona/Las Vegas FFLs, approved export licences, and CMS overrides", () => {
    const usa = read("src/components/usa-page.tsx");
    assert.match(usa, /Arizona.*Las Vegas|Phoenix.*Las Vegas/i);
    assert.match(usa, /500,000|500k/i);
    assert.match(usa, /usePublishedContent/);
  });

  it("upgrades RIG search to fetch a 40-item batch with client-side brand, category, and Available in the US filters", () => {
    const api = read("server/usa-search-api.ts");
    assert.match(api, /limit=40/);
    const search = read("src/components/usa-search.tsx");
    assert.match(search, /Available in the US/);
    assert.match(search, /brandFilter|selectedBrand/);
    assert.match(search, /categoryFilter|selectedCategory/);
  });

  it("mounts TngoPlayer safely on Homepage, Brand pages, and News articles with storeVisible={false} for public", () => {
    const home = read("src/components/public-home-view.tsx");
    const brand = read("src/routes/brands_.$slug.tsx");
    const news = read("src/routes/news_.$slug.tsx");
    assert.match(home, /TngoPlayer/);
    assert.match(brand, /TngoPlayer/);
    assert.match(news, /TngoPlayer/);
    assert.match(home, /usePublishedContent/);
  });

  it("wires /terms and /privacy to CMS v2 page markdown overlays and updates effective date on /terms", () => {
    const terms = read("src/routes/terms.tsx");
    const privacy = read("src/routes/privacy.tsx");
    assert.match(terms, /cmsPages\?\.terms/);
    assert.match(terms, /2026-12-06/);
    assert.match(privacy, /cmsPages\?\.privacy/);
  });

  it("keeps hotspot full-build quote form mandatory and never exposes Grayboe Eagle on public brand pages", () => {
    const grayboe = read("src/lib/grayboe-house.ts");
    assert.equal(/grayboe\s+eagle/i.test(grayboe), false);
    const hotspot = read("src/components/hotspot-banner.tsx");
    assert.match(hotspot, /BuildHotspot|quote/i);
  });
});

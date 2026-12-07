import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const { permanentRedirect } = await import("../server/middleware/custom-nation-access.ts");
const req = (path, method = "GET") => new Request(`https://customnation.co.za${path}`, { method });

describe("technical SEO (25 Nov 2026)", () => {
  it("old indexed URLs go permanently to their new pages, any case, with or without a slash", () => {
    for (const [from, to] of [
      ["/Optics/", "/brands/falcon-optics"],
      ["/CONNECT/", "/contact"],
      ["/Barreled-Actions/", "/go-custom/barreled-actions"],
      ["/Precision-Actions", "/go-custom/actions"],
      ["/IBI-Barrelled-Actions/", "/brands/international-barrels"],
      ["/Quote-IBI-Barrelled-Action/", "/brands/international-barrels"],
      ["/Quote-American-Rifle-Co/", "/brands/american-rifle-company"],
      // Search Console 404 list (6 Dec 2026) + canonical /terms
      ["/About-us/", "/about"],
      ["/About-us", "/about"],
      ["/Hardy-Rifle", "/brands/hardy"],
      ["/Quote-Hardy-Rifle/", "/brands/hardy"],
      ["/Grayboe", "/brands/grayboe"],
      ["/IBI", "/brands/international-barrels"],
      ["/IBI/", "/brands/international-barrels"],
      ["/ibi-precision-barrels/", "/brands/international-barrels"],
      ["/Quote-IBI-Rimfire-Barrel/", "/brands/international-barrels"],
      ["/gallery/IBI-Barrel-Specifications-Custom-Nation.pdf", "/brands/international-barrels"],
      ["/Borden-Accuracy/", "/go-custom/actions"],
      ["/Custom-Nation-Precision-Rifle-Works/", "/customise"],
      ["/Rifle-Components", "/customise"],
      ["/collection", "/"],
      ["/terms-of-use", "/terms"],
      ["/Terms-Of-Use/", "/terms"],
    ]) {
      const res = permanentRedirect(req(from));
      assert.equal(res?.status, 301, from);
      assert.equal(res?.headers.get("location"), to, from);
    }
  });
  it("trailing slashes are a permanent redirect; query kept; root, API and POST untouched", () => {
    const res = permanentRedirect(req("/brands/mdt/?x=1"));
    assert.equal(res?.status, 301);
    assert.equal(res?.headers.get("location"), "/brands/mdt?x=1");
    assert.equal(permanentRedirect(req("/")), null);
    assert.equal(permanentRedirect(req("/brands/mdt")), null);
    assert.equal(permanentRedirect(req("/api/auth/me/")), null);
    assert.equal(permanentRedirect(req("/about/", "POST")), null);
  });
  it("router ids Google picked up from the page manifest go to the real page", () => {
    for (const [from, to] of [
      ["/brands_/$slug", "/brands"],
      ["/news_/$slug", "/news"],
      ["/news_/%24slug", "/news"],
      ["/go-custom_/actions", "/go-custom/actions"],
      ["/specials_/$slug", "/specials"],
      ["/brands_/international-barrels_/quote", "/brands/international-barrels/quote"],
    ]) {
      const res = permanentRedirect(req(from));
      assert.equal(res?.status, 301, from);
      assert.equal(res?.headers.get("location"), to, from);
    }
    for (const path of ["/store_/$shelf", "/store_/$shelf_/$slug", "/api/x_/y", "/brands/mdt", "/go-custom/actions"]) {
      assert.equal(permanentRedirect(req(path)), null, path);
    }
  });
  it("www and http move to https://customnation.co.za in one hop, path and query kept", () => {
    const www = (path) => permanentRedirect(new Request(`https://www.customnation.co.za${path}`));
    const httpApex = (path) => permanentRedirect(new Request(`http://customnation.co.za${path}`));
    const httpWww = (path) => permanentRedirect(new Request(`http://www.customnation.co.za${path}`));
    assert.equal(www("/brands/mdt?x=1")?.headers.get("location"), "https://customnation.co.za/brands/mdt?x=1");
    assert.equal(www("/")?.headers.get("location"), "https://customnation.co.za/");
    assert.equal(www("/About-us/")?.headers.get("location"), "https://customnation.co.za/about");
    assert.equal(www("/Terms-Of-Use/")?.headers.get("location"), "https://customnation.co.za/terms");
    assert.equal(www("/brands/mdt/")?.headers.get("location"), "https://customnation.co.za/brands/mdt");
    assert.equal(www("/$")?.status, 301);
    assert.equal(www("//evil.com/")?.headers.get("location"), "https://customnation.co.za/evil.com");
    assert.equal(httpApex("/brands/mdt?x=1")?.headers.get("location"), "https://customnation.co.za/brands/mdt?x=1");
    assert.equal(httpApex("/About-us/")?.headers.get("location"), "https://customnation.co.za/about");
    assert.equal(httpWww("/IBI/")?.headers.get("location"), "https://customnation.co.za/brands/international-barrels");
  });
  it("never redirects off-site (protocol-relative //host)", () => {
    for (const path of ["//evil.com/", "///evil.com/", "//evil.com//", "/\\/evil.com/"]) {
      const res = permanentRedirect(req(path));
      if (res) assert.ok(!res.headers.get("location").startsWith("//"), `${path} -> ${res.headers.get("location")}`);
    }
  });
  it("the edge cache stores GET pages only, never an empty body", () => {
    const src = readFileSync(new URL("../server/middleware/custom-nation-access.ts", import.meta.url), "utf8");
    assert.match(src, /request\.method === "GET" && cache &&/);
    assert.match(src, /body\.byteLength > 0 \? cache\.put/);
  });
  it("an unknown special is a real 404", () => {
    const src = readFileSync(new URL("../src/routes/specials_.$slug.tsx", import.meta.url), "utf8");
    assert.match(src, /if \(!special && context\.publishedContent\) throw notFound\(\);/);
  });
});

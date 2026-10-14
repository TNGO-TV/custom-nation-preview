import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const houseSweep = [
  readSrc("../components/site-chrome.tsx"),
  readSrc("./homepage.ts"),
  readSrc("./homepage-data.json"),
  readSrc("../routeTree.gen.ts"),
];

describe("CN M12 audit: FullHome already here, Coming Soon covers it", () => {
  it("leaves COMING_SOON_ONLY false — the Figma homepage stays the homepage", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
    assert.match(readSrc("./coming-soon-gate.ts"), /does NOT change the homepage/);
    const index = readSrc("../routes/index.tsx");
    const home = readSrc("../components/public-home.tsx");
    // The Figma homepage is the homepage before and after launch; the old FullHome is never served.
    assert.match(index, /return <PublicHome articles=\{articles\} \/>;/);
    assert.doesNotMatch(index, /FullHome/);
    assert.match(index, /loadNewsArticles/);
    assert.doesNotMatch(index, /ComingSoonHome/);
    assert.doesNotMatch(index, /AgeSplash/);
    assert.doesNotMatch(index, /Coming soon/);
    assert.match(home, /lines: \["CUSTOM NATION\.", "BUILT ON", "EXCELLENCE\."\]/);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon\./);
    assert.match(home, /href=\{`\/brands\/\$\{tile\.slug\}`\}/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.doesNotMatch(home, /while the public pages finish/);
    assert.doesNotMatch(home, /className="public-mark"/);
    assert.doesNotMatch(home, /SiteLogo/);
    assert.equal(comingSoonShouldRedirect("/news"), false);
    assert.equal(comingSoonShouldRedirect("/"), false);
  });

  it("serves published Ops articles for launch day", () => {
    const loader = readSrc("../../server/public-content.ts");
    assert.match(loader, /Published news comes from Operations/);
    assert.match(loader, /row\.kind === "article"/);
    assert.match(loader, /seed\.kind !== "article"/);
    assert.doesNotMatch(loader, /files\.articles/);
  });

  it("allows public /news for published articles", () => {
    assert.equal(comingSoonShouldRedirect("/news"), false);
    assert.equal(comingSoonShouldRedirect("/news/hst-mechanik-arrives"), false);
    assert.equal(comingSoonShouldRedirect("/"), false);
    const gate = readSrc("./coming-soon-gate.ts");
    assert.match(gate, /"\/news"/);
    assert.match(gate, /"\/news\/"/);
  });

  it("enables newsletter signup with Coming Soon off", () => {
    const gate = readSrc("./coming-soon-gate.ts");
    assert.match(gate, /export const NEWSLETTER_SIGNUP_AVAILABLE = true/);
    assert.match(gate, /export const COMING_SOON_ONLY = false/);
    const worker = readSrc("../../server/newsletter-api.ts");
    assert.match(worker, /findOrCreateCnPartner/);
    assert.match(worker, /odooConfigured/);
    assert.match(worker, /\/api\/newsletter/);
  });

  it("ships the public homepage frame-for-frame from Figma 345:486 (12 Oct 2026)", () => {
    const home = readSrc("../components/public-home.tsx");
    const images = readSrc("./home-images.ts");
    const css = readSrc("../styles/home-figma.css");
    const root = readSrc("../routes/__root.tsx");
    const styles = readSrc("../styles.css");
    assert.match(root, /\/images\/custom-nation-precision-rifle-works\.png/);
    assert.match(styles, /@import "\.\/styles\/home-figma\.css";/);
    const order = [
      'className="hf-hero"',
      'className="hf-strip"',
      'className="home-mantra"',
      'id="our-brands"',
      "<HomeWhyUsBand />",
      'className="public-section hf-sa-usa"',
      'className="public-section home-means"',
      "<ClientJourneyTracker />",
      "<HomeGoCustomBand />",
      "<HomeFeatureHotspots />",
      "<NewsBlock articles={articles} />",
      'className="hf-contact"',
      "<HouseNewsletter />",
      "<SiteFooter />",
    ];
    let at = -1;
    for (const marker of order) {
      const next = home.indexOf(marker);
      assert.ok(next > at, `${marker} out of order or missing`);
      at = next;
    }
    assert.match(home, /A JOURNEY TO SOUTH AFRICA\. 8 COUNTRIES\. ONE VISION/);
    assert.match(home, /Rooted in South Africa\. Connected to the world\./);
    assert.match(home, /Explore our brands/);
    assert.match(home, /Break the market\. Positively\./);
    for (const name of ["Hardy Rifles", "Grayboe Rifle Stocks", "Kroseg Precision", "American Rifle Company", "IBI Precision Systems", "Voere Rifles", "HST Mechanik", "Falcon Optical Systems"]) {
      assert.match(home, new RegExp(`name: "${name}"`));
    }
    assert.match(home, /15-30% lower pricing/);
    assert.match(home, /YOUR NEXT CONNECTION/);
    assert.match(home, /sales@customnation\.co\.za/);
    assert.doesNotMatch(home, /info@customnation/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.doesNotMatch(home, /usePublishedContent/);
    assert.doesNotMatch(home, /\bduty\b|ad valorem|\bVAT\b|margin multiplier/i);
    assert.doesNotMatch(images, /src: null/);
    assert.match(images, /hardy-rifle-hybrid-hero-custom-nation\.jpg/);
    assert.match(images, /MDT-Hero-One\.jpg/);
    assert.match(css, /\.hf-brands-grid/);
    assert.doesNotMatch(css, /\.home-brands-grid|\.home-sa-usa[^-]|\.home-why[^-]/);
  });

  it("falls back when Coming Soon gates the published-content server function", () => {
    const loader = readSrc("./published-content-loader.ts");
    const staff = readSrc("./staff-preview.ts");
    const root = readSrc("../routes/__root.tsx");
    assert.match(loader, /export async function loadPublishedContent/);
    assert.match(loader, /staticPublishedContent\(\)/);
    assert.doesNotMatch(loader, /createServerFn/);
    assert.doesNotMatch(loader, /publicPublishedContent/);
    assert.match(staff, /createIsomorphicFn/);
    assert.doesNotMatch(staff, /createServerFn/);
    assert.match(root, /loadPublishedContent/);
    assert.match(root, /loadStaffPreview/);
  });

  it("keeps paint matching studio gone — no route or house CTA", () => {
    for (const source of houseSweep) {
      assert.doesNotMatch(source, /paint matching studio|matching studio|\/paint-matching/i);
    }
  });
});

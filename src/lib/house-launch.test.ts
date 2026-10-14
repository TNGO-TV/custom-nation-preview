import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import { homeMediaFit } from "./home-media.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const houseSweep = [
  readSrc("../components/full-home.tsx"),
  readSrc("../components/coming-soon-home.tsx"),
  readSrc("../components/home-builder.tsx"),
  readSrc("../components/news-sidebar.tsx"),
  readSrc("../components/site-chrome.tsx"),
  readSrc("./homepage.ts"),
  readSrc("./homepage-data.json"),
  readSrc("../routeTree.gen.ts"),
];

describe("CN M12 audit: FullHome already here, Coming Soon covers it", () => {
  it("leaves COMING_SOON_ONLY true — FullHome stays covered", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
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

  it("keeps FullHome hero untouched and ships the 2026-10-05 brief section stack", () => {
    const home = readSrc("../components/full-home.tsx");
    assert.match(home, /className="hero house-hero"/);
    assert.match(home, /<HomeArcBand \/>/);
    assert.match(home, /<HomeBrandsBand \/>/);
    assert.match(home, /<HomeVisionBand \/>/);
    assert.match(home, /<HomeWhyUsBand \/>/);
    assert.match(home, /<HomeSaUsaBand \/>/);
    assert.match(home, /<JourneyStrip \/>/);
    assert.match(home, /<NewsSidebar \/>/);
    assert.match(home, /<NewsletterSignup \/>/);
    assert.match(home, /Build a rifle/);
    assert.doesNotMatch(home, /Why Choose Us|THE LATEST TRENDS|paint matching/i);
  });

  it("keeps homepage news as featured-left plus stacked-right wired to Ops articles", () => {
    const home = readSrc("../components/full-home.tsx");
    const desk = readSrc("../components/news-sidebar.tsx");
    assert.equal(home.split("<NewsSidebar").length - 1, 1);
    assert.match(home, /className="section wrap news-home"/);
    assert.match(desk, /className="news-desk"/);
    assert.match(desk, /className="news-desk-grid"/);
    assert.match(desk, /className="news-feature"/);
    assert.match(desk, /articles\.slice\(1, 4\)/);
    assert.match(desk, /className="news-desk-list"/);
    assert.match(desk, /className="news-list-copy"/);
    assert.doesNotMatch(desk, /article\.body/);
  });

  it("puts home photos in fixed frame wells", () => {
    const desk = readSrc("../components/news-sidebar.tsx");
    const brands = readSrc("../components/home-brands-band.tsx");
    const css = readSrc("../styles.css");
    const frames = readSrc("../styles/full-home.css");
    const brief = readSrc("../styles/home-brief.css");
    assert.match(desk, /<HomeFrame/);
    assert.match(brands, /home-brand-photo/);
    assert.match(css, /@import "\.\/styles\/full-home\.css"/);
    assert.match(css, /@import "\.\/styles\/home-brief\.css"/);
    assert.match(frames, /aspect-ratio: 16 \/ 10/);
    assert.match(frames, /\.home-frame-cover img \{\s*object-fit: cover;/);
    assert.match(brief, /aspect-ratio: 16 \/ 10/);
  });

  it("covers field stills and contains marks or cutouts", () => {
    assert.equal(homeMediaFit("/images/brand-photography/grayboe/halo-field.jpg"), "cover");
    assert.equal(homeMediaFit("/images/ibi/deuce-hero.jpg"), "cover");
    assert.equal(homeMediaFit("/images/brands/mdt.svg"), "contain");
    assert.equal(homeMediaFit("/images/collection/hst-a30.png"), "contain");
    assert.equal(homeMediaFit("/images/voere/lbw-hunter.png"), "contain");
    assert.equal(homeMediaFit("/images/brands/mdt/root/MDT-Hero-One.jpg"), "cover");
    assert.equal(homeMediaFit("/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg"), "contain");
    assert.equal(homeMediaFit("/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg"), "contain");
    assert.equal(homeMediaFit("/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg"), "cover");
  });

  it("wires the FullHome news desk to published Ops articles for launch day", () => {
    const desk = readSrc("../components/news-sidebar.tsx");
    const loader = readSrc("../../server/public-content.ts");
    assert.match(desk, /usePublishedContent/);
    assert.match(desk, /articles\.slice\(1, 4\)/);
    assert.match(desk, /href=\{`\/news\/\$\{featured\.slug\}`\}/);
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

  it("enables newsletter signup while Coming Soon stays on", () => {
    const gate = readSrc("./coming-soon-gate.ts");
    assert.match(gate, /export const NEWSLETTER_SIGNUP_AVAILABLE = true/);
    assert.match(gate, /export const COMING_SOON_ONLY = true/);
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

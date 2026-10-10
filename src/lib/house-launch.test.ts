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
    assert.match(
      readSrc("./coming-soon-gate.ts"),
      /To reveal FullHome publicly: flip COMING_SOON_ONLY to false/,
    );
    const index = readSrc("../routes/index.tsx");
    const home = readSrc("../components/public-home.tsx");
    assert.match(index, /comingSoon \? <PublicHome \/> : <FullHome \/>/);
    assert.doesNotMatch(index, /ComingSoonHome/);
    assert.doesNotMatch(index, /AgeSplash/);
    assert.doesNotMatch(index, /Coming soon/);
    assert.match(home, /<span className="title-rule" aria-hidden="true" \/>\s*CUSTOM NATION\./);
    assert.match(home, /className="public-hero-lede">Built on excellence\.<\/p>/);
    assert.doesNotMatch(home, /BUILT ON\s*<br \/>\s*EXCELLENCE\./);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon\./);
    assert.match(home, /href="\/customise"/);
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

  it("ships the PublicHome Figma brief (9–10 Oct 2026) with untouched hero", () => {
    const home = readSrc("../components/public-home.tsx");
    const tracker = readSrc("../components/client-journey-tracker.tsx");
    const images = readSrc("./home-images.ts");
    const css = readSrc("../styles/home-figma.css");
    const styles = readSrc("../styles.css");
    // Hero stays as it was
    assert.match(home, /<span className="title-rule" aria-hidden="true" \/>\s*CUSTOM NATION\./);
    assert.match(home, /className="public-hero-lede">Built on excellence\.<\/p>/);
    assert.match(home, /HOUSE_HERO/);
    assert.match(home, /href="\/customise"/);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon\./);
    // Section stack, in brief order
    const order = ["home-mantra", "OUR BRANDS", "WHY US?", "SA – USA", "WHAT THIS MEANS", "THE CLIENT JOURNEY", "<NewsBlock />", "YOUR NEXT CONNECTION"];
    let last = home.indexOf("<main");
    for (const marker of order) {
      const at = home.indexOf(marker, last + 1);
      assert.ok(at > last, `${marker} out of order or missing`);
      last = at;
    }
    assert.match(home, /Break the market\. Positively\./);
    assert.match(home, /custom-nation-precision-rifle-works\.png/);
    for (const point of ["Registered Firearm Dealers in South Africa", "Approved FFL in the USA", "1000 Import Permits registered", "4 Year US Export Permit", "ZERO MIDDLE ANYONE", "15-30% lower pricing", "Rapidly better delivery times", "The shake up needed in this industry", "You being part of change"]) {
      assert.ok(home.includes(point), point);
    }
    for (const name of ["American Rifle Company", "Grayboe Rifle Stocks", "Hardy Rifles", "Kroseg Precision", "HST Mechanik", "Falcon Optical Systems", "IBI Precision Systems", "MDT", "Voere Rifles"]) assert.ok(home.includes(`name: "${name}"`), name);
    assert.match(home, /href=\{`\/brands\/\$\{tile\.slug\}`\}/);
    assert.match(css, /\.home-brands-grid \{[\s\S]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    // Images live in one slot file with alt text
    assert.match(home, /HOME_IMAGES\.brands/);
    assert.match(images, /alt/);
    // Client journey tracker: six milestones, Phoenix, EU and NZ flights
    assert.match(home, /<ClientJourneyTracker \/>/);
    for (const m of ["Order placed", "Import permit received", "Order arrived in South Africa", "Order on way to dealer", "Arrived at dealership", "Collect your dream rifle"]) assert.ok(tracker.includes(m), m);
    assert.match(tracker, /PHOENIX, AZ/);
    assert.match(tracker, /EUROPE/);
    assert.match(tracker, /NEW ZEALAND/);
    assert.match(tracker, /prefers-reduced-motion/);
    // News: published articles, lead plus up to three stacked
    assert.match(home, /usePublishedContent/);
    assert.match(home, /rest\.slice\(0, 3\)/);
    assert.match(styles, /@import "\.\/styles\/home-figma\.css"/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.doesNotMatch(home, /Order at LAX/);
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

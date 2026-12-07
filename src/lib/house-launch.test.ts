import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, publicShouldNotFound, publicShouldRedirect } from "./coming-soon-gate.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const houseSweep = [
  readSrc("../components/site-chrome.tsx"),
  readSrc("./homepage.ts"),
  readSrc("./homepage-data.json"),
  readSrc("../routeTree.gen.ts"),
];

describe("CN M12 audit: FullHome already here; site live since 19 Oct 2026 (Coming Soon off)", () => {
  it("keeps COMING_SOON_ONLY off so logged-out visitors get the public pages", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
    const index = readSrc("../routes/index.tsx");
    const loader = readSrc("../components/public-home.tsx");
    const home = readSrc("../components/public-home-view.tsx");
    assert.match(loader, /import\("\.\/public-home-view"\)/);
    assert.doesNotMatch(loader, /Article one/);
    assert.doesNotMatch(loader, /hf-hero/);
    assert.match(index, /ComingSoonHome/);
    assert.match(index, /return <PublicHome articles=\{articles\} \/>;/);
    assert.doesNotMatch(index, /FullHome/);
    assert.match(index, /loadNewsArticles/);
    assert.doesNotMatch(index, /AgeSplash/);
    assert.match(home, /lines: \["CUSTOM NATION\.", "BUILT ON", "EXCELLENCE\."\]/);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon\./);
    assert.match(home, /href=\{`\/brands\/\$\{tile\.slug\}`\}/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.doesNotMatch(home, /while the public pages finish/);
    assert.doesNotMatch(home, /className="public-mark"/);
    assert.doesNotMatch(home, /SiteLogo/);
    assert.equal(publicShouldRedirect("/"), false);
    assert.equal(publicShouldRedirect("/specials"), false);
    assert.equal(publicShouldRedirect("/usa"), false);
    assert.equal(publicShouldRedirect("/brands/mdt"), false);
  });

  it("serves published Operations / CMS v2 articles for launch day", () => {
    const loader = readSrc("../../server/public-content.ts");
    assert.match(loader, /loadPublishedCmsBundle/);
    assert.match(loader, /bundle\.news/);
    assert.match(loader, /row\.kind === "article"/);
    assert.doesNotMatch(loader, /files\.articles/);
  });

  it("serves public pages to logged-out visitors; hidden and unknown paths still 404", () => {
    assert.equal(publicShouldRedirect("/news"), false);
    assert.equal(publicShouldRedirect("/account"), false);
    assert.equal(publicShouldRedirect("/account", true), false);
    assert.equal(publicShouldNotFound("/account"), false);
    assert.equal(publicShouldNotFound("/account/documents/test"), false);
    assert.equal(publicShouldNotFound("/no-such-page"), true);
    assert.equal(publicShouldRedirect("/news/hst-mechanik-arrives"), false);
    assert.equal(publicShouldRedirect("/"), false);
    assert.equal(publicShouldRedirect("/specials"), false);
    assert.equal(publicShouldRedirect("/usa"), false);
    assert.equal(publicShouldNotFound("/sale"), true);
    assert.equal(publicShouldNotFound("/calculator"), true);
    const gate = readSrc("./coming-soon-gate.ts");
    assert.match(gate, /"\/news"/);
    assert.match(gate, /"\/news\/"/);
  });

  it("enables newsletter signup on the live site", () => {
    const gate = readSrc("./coming-soon-gate.ts");
    assert.match(gate, /export const NEWSLETTER_SIGNUP_AVAILABLE = true/);
    assert.match(gate, /export const COMING_SOON_ONLY = false/);
    const worker = readSrc("../../server/newsletter-api.ts");
    assert.match(worker, /cn_newsletter_signups/);
    assert.doesNotMatch(worker, /odoo/i);
    assert.match(worker, /\/api\/newsletter/);
  });

  it("ships the public homepage from Figma v2 614:154 (22 Oct 2026, #152)", () => {
    const home = readSrc("../components/public-home-view.tsx");
    const loader = readSrc("../components/public-home.tsx");
    const images = readSrc("./home-images.ts");
    const css = readSrc("../styles/home-figma.css");
    const root = readSrc("../routes/__root.tsx");
    const styles = readSrc("../styles.css");
    assert.match(root, /\/images\/custom-nation-precision-rifle-works\.png/);
    assert.match(readSrc("../styles/deferred.css"), /@import "\.\/home-figma\.css";/);
    assert.doesNotMatch(styles, /home-figma\.css/);
    assert.doesNotMatch(styles, /deferred\.css/);
    assert.match(home, /import "\.\.\/styles\/deferred\.css"/);
    assert.match(loader, /import\("\.\/public-home-view"\)/);
    assert.match(readSrc("../components/house-blocks.tsx"), /import "\.\.\/styles\/deferred\.css"/);
    assert.match(readSrc("../components/house-blocks.tsx"), /hb-well-name/);
    const bands = readSrc("../components/home-story-bands.tsx");
    // v2: Why-us, SA–USA and the client journey merged into one HomeSaUsaBand; no separate .home-means band.
    const order = [
      'className="hf-hero"',
      'className="hf-strip"',
      'className="home-mantra"',
      'id="our-brands"',
      "<HomeSaUsaBand />",
      "<HomeConfiguratorBand />",
      "<HomeGoCustomBand />",
      "<HomeFeatureHotspots />",
      "<NewsBlock articles={articles} />",
      "<HouseNewsletter />",
      "<SiteFooter />",
    ];
    let at = -1;
    for (const marker of order) {
      const next = home.indexOf(marker);
      assert.ok(next > at, `${marker} out of order or missing`);
      at = next;
    }
    for (const gone of ["<HomeWhyUsBand />", "hf-sa-usa", "home-means", "home-journey"])
      assert.doesNotMatch(home, new RegExp(gone), `${gone} was removed in #152`);
    // Owner, 26 Oct 2026: the green contact strip doubled the footer — removed.
    assert.doesNotMatch(home, /hf-contact|YOUR NEXT CONNECTION/);
    assert.match(bands, /export function HomeSaUsaBand/);
    assert.match(bands, /<ClientJourneyTracker \/>/);
    assert.match(home, /A JOURNEY TO SOUTH AFRICA\. 8 COUNTRIES\. ONE VISION/);
    assert.match(home, /Rooted in South Africa\. Connected to the world\./);
    assert.match(home, /Explore our brands/);
    assert.match(home, /Break the market\. Positively\./);
    for (const name of ["Hardy Rifles", "Grayboe Rifle Stocks", "Kroseg Precision", "American Rifle Company", "IBI Precision Systems", "Voere Rifles", "HST Mechanik", "Falcon Optical Systems"]) {
      assert.match(home, new RegExp(`name: "${name}"`));
    }
    // Live since 19 Oct 2026: the news block renders the published articles and nothing invented.
    assert.doesNotMatch(home, /being written/);
    assert.doesNotMatch(home, /Copy still to come/);
    assert.match(home, /<NewsBlock articles=\{articles\} \/>/);
    assert.match(readSrc("../styles/figma-frame.css"), /--cn-pipe-width: 3px/);
    assert.match(readSrc("../styles/figma-frame.css"), /--cn-pipe-height: 14px/);
    assert.match(readSrc("../styles/figma-frame.css"), /--cn-pipe-gap: 12px/);
    assert.match(readSrc("../components/coming-soon-home.tsx"), /EyebrowPipe/);
    assert.match(readSrc("../components/house-blocks.tsx"), /EyebrowPipe/);
    // Contact lives in the footer (the homepage contact strip was removed 26 Oct 2026).
    assert.match(readSrc("../components/site-chrome.tsx"), /sales@customnation\.co\.za/);
    assert.doesNotMatch(home, /info@customnation/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.match(home, /usePublishedContent/);
    assert.match(home, /TngoPlayer/);
    assert.doesNotMatch(home, /\bduty\b|ad valorem|\bVAT\b|margin multiplier/i);
    assert.doesNotMatch(bands, /\bduty\b|ad valorem|\bVAT\b|margin multiplier/i);
    assert.doesNotMatch(images, /src: null/);
    assert.match(images, /hardy\/hybrid-studio\.jpg/);
    assert.match(images, /LSS-GEN3-Competitor3\.jpeg/);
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
    assert.match(staff, /\/api\/staff\/session/);
    assert.doesNotMatch(staff, /\.client\(\(\) => false\)/);
    assert.match(root, /loadPublishedContent/);
    assert.match(root, /loadStaffPreview/);
  });

  it("keeps paint matching studio gone — no route or house CTA", () => {
    for (const source of houseSweep) {
      assert.doesNotMatch(source, /paint matching studio|matching studio|\/paint-matching/i);
    }
  });
});

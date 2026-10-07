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

  it("ships PublicHome brief stack with brands×3 and untouched hero", () => {
    const home = readSrc("../components/public-home.tsx");
    const brands = readSrc("../components/home-brands-band.tsx");
    const sales = readSrc("./brand-sales.ts");
    const css = readSrc("../styles/home-brief.css");
    const publicCss = readSrc("../styles/public-home.css");
    const root = readSrc("../routes/__root.tsx");
    assert.match(root, /\/images\/custom-nation-precision-rifle-works\.png/);
    assert.doesNotMatch(root, /favicon\.svg/);
    assert.match(home, /<span className="title-rule" aria-hidden="true" \/>\s*CUSTOM NATION\./);
    assert.match(home, /className="public-hero-lede">Built on excellence\.<\/p>/);
    assert.doesNotMatch(home, /BUILT ON\s*<br \/>\s*EXCELLENCE\./);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon\./);
    assert.match(home, /className="public-hero"/);
    assert.match(home, /HOUSE_HERO/);
    assert.doesNotMatch(home, /HomeArcBand/);
    assert.doesNotMatch(home, /HomeVisionBand/);
    assert.match(home, /<SectionTitle>A SHARED STANDARD<\/SectionTitle>/);
    assert.doesNotMatch(home, /A WORLD OF KNOW-HOW/);
    assert.match(home, /<SectionTitle>GET READY FOR 2027  Great Specials Now Available<\/SectionTitle>/);
    assert.doesNotMatch(home, /GET READY FOR 2027:/);
    assert.match(publicCss, /\.public-home \.home-brand-tile h3 \{[\s\S]*position: static;/);
    assert.match(publicCss, /\.public-ready \.home-brand-tile h3 \{[\s\S]*position: static;/);
    assert.match(publicCss, /\.public-home \.home-brand-photo \{[\s\S]*background: #ffffff;/);
    assert.match(publicCss, /height: 682px/);
    assert.match(publicCss, /width: 419px/);
    assert.match(publicCss, /height: 390px/);
    assert.match(publicCss, /aspect-ratio: 419 \/ 390/);
    assert.match(publicCss, /height: 710px/);
    assert.doesNotMatch(publicCss, /linear-gradient\(180deg, transparent, rgba\(36, 39, 34/);
    assert.match(home, /CLIENT JOURNEY/);
    assert.match(home, /A MARKET NOW OPEN/);
    assert.match(home, /LETS BUILD A CONNECTION/);
    assert.match(home, /BEYOND THE GEAR/);
    assert.match(home, /hidden/);
    assert.match(home, /OUT THERE\. IN EVERYDAY/);
    assert.match(home, /YOUR NEXT CONNECTION/);
    assert.match(home, /\{tile\.name\}/);
    assert.doesNotMatch(home, /tile\.line/);
    assert.match(home, /PUBLIC_BRAND_TILES\.map/);
    assert.doesNotMatch(home, /HOME_BRAND_TILES/);
    assert.match(home, /name: "Hardy"/);
    assert.match(home, /name: "Grayboe"/);
    assert.match(home, /name: "Kroseg"/);
    assert.match(home, /name: "MDT"/);
    assert.match(home, /name: "ARC"/);
    assert.match(home, /name: "IBI"/);
    assert.match(home, /name: "VOERE"/);
    assert.match(home, /name: "HST"/);
    assert.match(home, /name: "Falcon"/);
    assert.match(home, /\/images\/brand-photography\/hardy\/carbon-hunter\.jpg/);
    assert.match(home, /\/images\/brands\/heroes\/Grayboe\.jpeg/);
    assert.match(home, /\/images\/kroseg\/kroseg-precision-stock-colour-hero\.jpg/);
    assert.match(home, /\/images\/brands\/mdt\/drt\/DRT-Lifestyle\.webp/);
    assert.match(home, /\/images\/brand-heroes\/american-rifle-company\.jpeg/);
    assert.match(home, /\/images\/ibi\/deuce-hero\.jpg/);
    assert.match(home, /\/images\/brand-heroes\/voere-rifles\.jpeg/);
    assert.match(home, /\/images\/brand-photography\/hst-mechanik\/hst-field-hero-custom-nation\.jpg/);
    assert.match(home, /\/images\/brand-photography\/falcon\/falcon-s10i-leaves-custom-nation\.jpg/);
    assert.match(home, /Hardy_CASO_SamY_2024-18\.jpg/);
    assert.match(publicCss, /\.public-brand-grid \{\s*display: grid;\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    assert.match(publicCss, /\.public-ready-grid,\s*\.public-everyday \.public-brand-grid \{\s*display: grid;\s*grid-template-columns: repeat\(3, 419px\);/);
    assert.match(publicCss, /aspect-ratio: 16 \/ 9/);
    assert.match(publicCss, /\.public-home \.home-brand-photo img[\s\S]*object-fit: cover/);
    assert.match(publicCss, /\.public-home \.home-brand-photo img[\s\S]*position: absolute/);
    assert.match(publicCss, /\.public-home \.home-brand-tile \{[\s\S]*opacity: 1;[\s\S]*animation: none;/);
    assert.match(publicCss, /background: #f2efe7/);
    assert.match(publicCss, /#242722/);
    assert.match(publicCss, /#74785b/);
    assert.match(publicCss, /#686b60/);
    assert.match(publicCss, /#fcfaf4/);
    assert.match(publicCss, /text-align: justify/);
    assert.match(publicCss, /hyphens: none/);
    assert.match(home, /\/go-custom\/barreled-actions/);
    assert.match(home, /Rifle Stocks/);
    assert.doesNotMatch(home, /href="\/go-custom\/stocks"/);
    assert.match(home, /href="\/news"/);
    assert.match(home, /className="button sage"/);
    assert.doesNotMatch(home, /button red/);
    assert.match(home, /public-market-photo/);
    assert.match(home, /\/images\/brand-photography\/grayboe\/halo-field\.jpg/);
    assert.match(publicCss, /\.public-home \.button\.sage[\s\S]*background: #74785b/);
    assert.match(publicCss, /\.public-home \.button\.sage[\s\S]*color: #fcfaf4/);
    assert.match(publicCss, /\.public-section \{[\s\S]*padding-top: 88px;/);
    assert.match(publicCss, /\.public-next \{[\s\S]*margin-bottom: 48px;[\s\S]*background: #e8e4da;/);
    assert.match(publicCss, /\.public-home \.site-footer \{[\s\S]*background: #242722;/);
    assert.match(publicCss, /\.public-section-title \{[\s\S]*color: #242722;[\s\S]*font-weight: 600;[\s\S]*font-stretch: condensed;/);
    assert.match(home, /className="title-rule"/);
    assert.match(publicCss, /\.public-section-title \.title-rule \{[\s\S]*width: 3px;[\s\S]*background: var\(--red\);/);
    assert.match(publicCss, /\.public-portal-card dt \{[\s\S]*color: #74785b;[\s\S]*font-size: 11px;/);
    assert.match(publicCss, /\.public-market \{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/);
    assert.match(home, /Talk partnerships/);
    assert.match(home, /Brand and distribution enquiries/);
    assert.match(home, /Retail and business enquiries/);
    assert.match(home, /GeneralEnquiryForm compact/);
    assert.match(home, /defaultSubject="Partnerships"/);
    assert.match(home, /NewsletterSignup hideCopy/);
    assert.match(home, /SiteSocials/);
    assert.match(home, /Order at LAX/);
    assert.match(home, /Order number/);
    assert.match(home, /CN-0001/);
    assert.match(home, /Every order has a trackable journey/);
    assert.match(home, /Clients can upload paperwork for the licence application/);
    assert.match(home, /Next update/);
    assert.match(home, /public-portal-card/);
    assert.doesNotMatch(home, /<ol className="public-journey-stages"/);
    assert.doesNotMatch(home, /public-portal-stages/);
    assert.match(home, /<JourneyStages \/>/);
    assert.match(home, /public-flash-dot/);
    assert.doesNotMatch(home, /public-journey-photo/);
    assert.match(home, /public-connect-photo/);
    assert.doesNotMatch(home, /className="public-mark"/);
    assert.match(brands, /salesFor\("international-barrels"\)\?\.headline/);
    assert.match(sales, /headline: "When winning matters\."/);
    assert.doesNotMatch(brands, /ibiMindset/);
    assert.doesNotMatch(brands, /PRECISION IS NOT JUST A STANDARD/);
    assert.match(brands, /DRT, ACC Elite, ACC Premier GEN2, HNT26, and TIMBR CORE\./);
    assert.match(home, /NO MIDDLE ANYONE\. NO PRICE GOUGING\. NO MONOPOLY\./);
    assert.match(home, /usePublishedContent/);
    assert.match(home, /article\.name/);
    assert.doesNotMatch(home, /Article one/);
    assert.match(brands, /slug: "voere"/);
    assert.match(css, /grid-template-columns: repeat\(3,/);
    assert.doesNotMatch(home, /coming soon/i);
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

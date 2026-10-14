import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import { listingHousePhoto, photoHouseFit } from "./brand-house.ts";
import { BRAND_TILE_SKUS, brandTileForSlug } from "./brand-tile-skus.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const brandSources = [
  readSrc("../routes/brands.tsx"),
  readSrc("../routes/brands_.$slug.tsx"),
  readSrc("../archive/associated-brands/brands_.associated.tsx"),
  readSrc("../components/brand-directory.tsx"),
  readSrc("../components/brand-editorial.tsx"),
  readSrc("../styles/brand-content.css"),
];

describe("CN M15: brand pages house redesign", () => {
  it("leaves Coming Soon untouched", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
  });

  it("gives listing an editorial house hero; associated page is archived not live", () => {
    const listing = readSrc("../routes/brands.tsx");
    const archived = readSrc("../archive/associated-brands/brands_.associated.tsx");
    assert.match(listing, /className="brand-house brand-index"/);
    assert.match(listing, /brand-index-hero/);
    assert.match(listing, /HOUSE_HERO/);
    assert.match(listing, /The line\./);
    assert.doesNotMatch(listing, /\/brands\/associated/);
    assert.match(archived, /className="brand-house associated-house"/);
    assert.match(archived, /brand-index-hero/);
    assert.doesNotMatch(listing, /directory-page/);
  });

  it("retires associated brands from live routes", () => {
    const slug = readSrc("../routes/brands_.$slug.tsx");
    assert.match(slug, /relationship === "associated"/);
    assert.match(slug, /throw notFound\(\)/);
    assert.doesNotMatch(slug, /to: "\/brands\/associated"/);
  });

  it("uses photography frames, not white WordPress tiles", () => {
    const directory = readSrc("../components/brand-directory.tsx");
    const css = readSrc("../styles/brand-content.css");
    assert.match(directory, /house-maker-frame/);
    assert.match(directory, /listingHousePhoto/);
    assert.match(css, /aspect-ratio:\s*16\s*\/\s*10/);
    assert.match(css, /\.brand-house \.maker-card\.house-maker/);
    assert.match(css, /background:\s*#111814/);
    assert.doesNotMatch(css, /purple|#6[bB]21[aA]8|#7[cC]3[aA][eE][dD]/);
  });

  it("keeps heroes responsive and titles inside the padded column", () => {
    const css = readSrc("../styles/brand-content.css");
    assert.match(css, /object-fit:\s*cover\s*!important/);
    assert.match(css, /object-position:\s*50%\s*38%/);
    assert.match(css, /overflow-x:\s*hidden/);
    assert.match(css, /calc\(100% - 48px\)/);
    assert.match(css, /margin-left:\s*auto\s*!important/);
    assert.match(css, /overflow-wrap:\s*anywhere/);
    assert.doesNotMatch(css, /\.brand-house\.house-hardy \.brand-cinematic-copy\s*\{[^}]*margin-left:\s*0/);
  });

  it("fits cutouts on ink and field photographs in the frame", () => {
    assert.equal(photoHouseFit("/images/voere/lbw-hunter.png"), "contain");
    assert.equal(photoHouseFit("/images/brands/mdt.svg"), "contain");
    assert.equal(photoHouseFit("/images/brand-photography/grayboe/halo-field.jpg"), "cover");
    assert.match(listingHousePhoto("mdt"), /MDT-Hero-One/);
    assert.match(listingHousePhoto("hardy"), /hardy-rifle-hybrid-hero/);
  });

  it("keeps Custom Nation voice — no Pretoria brand, no public formula", () => {
    const joined = brandSources.join("\n");
    assert.doesNotMatch(joined, /\bPretoria\b/);
    assert.doesNotMatch(joined, /add to cart|checkout now|pay online|VAT \+|duty formula/i);
  });
});

describe("Ops configurator, CRM, sale shell, and brand product slots", () => {
  it("leaves Coming Soon on and allows /sale", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
    assert.equal(comingSoonShouldRedirect("/"), false);
    assert.equal(comingSoonShouldRedirect("/sale"), false);
    assert.equal(comingSoonShouldRedirect("/news"), false);
  });

  it("adds Configurator and CRM as Ops tabs without configurator placeholder chrome", () => {
    const shell = readSrc("../components/portal-shell.tsx");
    const ops = readSrc("../routes/operations.tsx");
    assert.match(shell, /label: "Configurator"/);
    assert.match(shell, /label: "CRM"/);
    assert.match(ops, /tab === "configurator" && <ConfiguratorTab \/>/);
    assert.match(ops, /tab === "crm"/);
    assert.match(ops, /cpq-frame/);
    assert.match(ops, /CONFIGURE THE RIFLE/);
    const cpq = readSrc("../components/cpq-shell.tsx");
    assert.doesNotMatch(cpq, /\[PLACEHOLDER/);
    assert.match(cpq, /no price is ever shown to the client/);
    assert.match(cpq, /Request quote/);
    assert.match(cpq, /cpq-photo-well/);
    assert.match(cpq, /disabled/);
    const sale = readSrc("../routes/sale.tsx");
    assert.match(sale, /Configure the rifle/);
    assert.doesNotMatch(sale, /Photography and descriptions follow/);
    assert.doesNotMatch(sale, /\[PLACEHOLDER/);
    const crm = readSrc("../components/crm-shell.tsx");
    assert.doesNotMatch(crm, /\[PLACEHOLDER/);
    assert.match(crm, /Client records from Odoo are not available right now/);
    assert.match(crm, /Opportunities from Odoo are not available right now/);
    assert.match(crm, /Activities from Odoo are not available right now/);
    const lists = readSrc("./crm-lists.ts");
    assert.match(crm, /listCnCrmPartners/);
    assert.match(crm, /listCnCrmOpportunities/);
    assert.match(crm, /listCnCrmActivities/);
    assert.match(crm, /\/api\/crm\/health/);
    assert.match(lists, /export function listCnCrmPartners/);
    assert.match(lists, /export function listCnCrmOpportunities/);
    assert.match(lists, /export function listCnCrmActivities/);
    assert.match(lists, /\/api\/crm\/partners\?/);
    assert.match(lists, /\/api\/crm\/opportunities\?/);
    assert.match(lists, /\/api\/crm\/activities\?/);
    assert.match(readSrc("../../scripts/crm-api.mjs"), /\/api\/crm\/invoice-after-accept/);
    assert.match(crm, /Custom Nation/);
    assert.doesNotMatch(`${cpq}\n${crm}\n${readSrc("../routes/sale.tsx")}\n${readSrc("../../scripts/crm-api.mjs")}`, /odoo\.com|workers\.dev/);
    assert.doesNotMatch(`${cpq}\n${sale}`, /mission\s*first|missionfirst|\bmft\b/i);
  });

  it("ships /sale as its own route", () => {
    assert.match(readSrc("../routes/sale.tsx"), /createFileRoute\("\/sale"\)/);
    assert.match(readSrc("../routeTree.gen.ts"), /path: '\/sale'/);
  });

  it("puts a company-2 product tile on each exclusive brand page", () => {
    const catalogue = JSON.parse(readSrc("./catalogue-data.json")) as {
      brands: { slug: string; relationship: string }[];
    };
    const slugs = catalogue.brands
      .filter((brand) => brand.relationship === "exclusive")
      .map((brand) => brand.slug)
      .sort();
    assert.deepEqual(slugs, [
      "american-rifle-company",
      "falcon-optics",
      "grayboe",
      "hardy",
      "hst-mechanik",
      "international-barrels",
      "mdt",
      "voere",
    ]);
    assert.deepEqual(
      BRAND_TILE_SKUS.map((tile) => tile.brandSlug).sort(),
      slugs,
    );
    const line = readSrc("../components/brand-product-line.tsx");
    assert.doesNotMatch(line, /\[PLACEHOLDER: Product/);
    assert.doesNotMatch(line, /PRODUCT_SLOTS/);
    assert.match(line, /source: "brand-tile"/);
    assert.match(line, /lines: \[\{ name: tile\.name, code, qty: 1 \}\]/);
    assert.match(line, /phone_verified/);
    assert.match(line, /Sign in to get a quote/);
    assert.match(line, /href="\/account"/);
    assert.match(line, /if \(!signedIn \|\| !code\) return/);
    const hardy = readSrc("../components/hardy-house.tsx");
    assert.match(hardy, /id="quote"/);
    assert.match(hardy, /hardyHero\.headline/);
    assert.doesNotMatch(hardy, /BrandProductLine|HardyStockBlock/);
    assert.match(line, /data-sku-state="NO_ODOO_SKU"/);
    assert.doesNotMatch(line, /send-to-odoo|createCnSalesQuotation|odoo\.com|workers\.dev/i);
    assert.match(readSrc("../routes/brands_.$slug.tsx"), /<BrandProductLine brandSlug=\{brand\.slug\} \/>/);
    for (const file of ["arc-house", "hst-house", "grayboe-house", "ibi-house"]) {
      assert.doesNotMatch(readSrc(`../components/${file}.tsx`), /<BrandProductLine/);
    }
    const mdtHouse = readSrc("../components/mdt-house.tsx");
    assert.doesNotMatch(mdtHouse, /BrandProductLine|Talk to us/);
    assert.match(mdtHouse, /source: "mdt-house"/);
    assert.match(mdtHouse, /disabled=\{!signedIn \|\| loading \|\| busy\}/);
    assert.doesNotMatch(readSrc("../archive/associated-brands/brands_.associated.tsx"), /BrandProductLine/);
    assert.match(readSrc("../routes/brands_.$slug.tsx"), /relationship === "associated"/);
    assert.match(readSrc("../routes/brands_.$slug.tsx"), /throw notFound\(\)/);

    assert.equal(brandTileForSlug("falcon-optics")?.defaultCode, "X40iA");
    assert.equal(
      brandTileForSlug("international-barrels")?.defaultCode,
      "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223",
    );
    assert.equal(brandTileForSlug("voere")?.defaultCode, null);
    assert.equal(brandTileForSlug("voere")?.status, "NO_ODOO_SKU");
    for (const slug of slugs) {
      if (slug === "voere") continue;
      assert.ok(brandTileForSlug(slug)?.defaultCode, slug);
    }
    const seedSrc = readSrc("./brand-tile-skus.mjs");
    assert.doesNotMatch(seedSrc, /odoo\.com|workers\.dev/i);
    assert.doesNotMatch(seedSrc, /company_id:\s*[13]\b/);
    const devQuote = readSrc("../../scripts/cms-api-plugin.mjs");
    assert.match(devQuote, /canonicalBrandTileLines/);
    assert.match(devQuote, /json\.source === "brand-tile"/);
    assert.doesNotMatch(devQuote, /odoo\.com|workers\.dev/i);
  });

  it("puts a short brand name on each house hero", () => {
    assert.match(readSrc("../components/kroseg-house.tsx"), /title="Kroseg Precision"/);
    assert.doesNotMatch(readSrc("../components/kroseg-house.tsx"), /THE NEW STANDARD IN CARBON FIBRE/);
    assert.match(readSrc("./voere-house.ts"), /voereHeroLine = "VOERE"/);
    assert.doesNotMatch(readSrc("./voere-house.ts"), /FOR DECADES, THE VOERE BRAND/);
    assert.match(readSrc("./hardy-house.ts"), /headline: "Hardy Rifle"/);
    assert.doesNotMatch(readSrc("../components/hardy-house.tsx"), /PRECISION CRAFTED HUNTING RIFLES|HARDY RIFLES/);
    assert.match(readSrc("../components/grayboe-house.tsx"), /title="Grayboe"/);
    assert.doesNotMatch(readSrc("../components/grayboe-house.tsx"), /THE PEOPLE'S RIFLESTOCK/);
    // ARC page follows the Figma master (10:2).
    const arcHouse = readSrc("../components/arc-house.tsx");
    const arcCopy = readSrc("./arc-page.ts");
    assert.match(arcCopy, /title: "American Rifle Company"/);
    assert.match(arcCopy, /tagline: "Dispatching the competition\."/);
    assert.doesNotMatch(arcCopy, /WE ENCOURAGE YOU TO LIVE AND LET LIVE/);
    assert.doesNotMatch(arcHouse, /Apparel|Range Bags/);
    assert.match(arcCopy, /brand-heroes\/american-rifle-company\.jpeg/);
    assert.match(arcCopy, /heading: "XYLO Chassis"/);
    assert.match(arcCopy, /heading: "Coup De Grâce"/);
    assert.match(arcCopy, /DEFINING THE\\nAMERICAN DREAM/);
    assert.match(arcCopy, /Made in Mukilteo, WA, USA/);
    assert.match(arcHouse, /<OrderJourneyBand \/>/);
    assert.match(readSrc("../components/house-blocks.tsx"), /Client login/);
    assert.match(readSrc("../styles/house-figma.css"), /height: 682px/);
    assert.match(readSrc("../styles/house-figma.css"), /--hb-sage: #74785b/);
    assert.match(readSrc("./ibi-house.ts"), /ibiMindset = "IBI Precision Systems"/);
    assert.doesNotMatch(readSrc("./ibi-house.ts"), /PRECISION IS NOT JUST A STANDARD/);
    assert.match(readSrc("./falcon-page.ts"), /title: "Falcon Optical Systems"/);
    assert.doesNotMatch(readSrc("../components/falcon-house.tsx"), /Competition optics are Falcon/);
    assert.match(readSrc("./mdt-page.ts"), /title: "MDT"/);
    assert.match(readSrc("./mdt-page.ts"), /tagline: "YOUR BEST SHOT\."/);
    assert.match(readSrc("./hst-page.ts"), /title: "HST Mechanik"/);
    assert.match(readSrc("./hst-page.ts"), /HAHN SYSTEMS AND\\nTECHNOLOGY/);
    assert.match(readSrc("./hst-page.ts"), /heading: "BARRELED ACTIONS"/);
    assert.match(readSrc("../components/hst-house.tsx"), /source="hst-house"/);
  });
});

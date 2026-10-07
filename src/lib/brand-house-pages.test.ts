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
    assert.match(css, /Brand hero titles match HST/);
    assert.match(css, /\.brand-house \.brand-cinematic-copy h1 \{[\s\S]*text-align: left !important;[\s\S]*font-size: clamp\(2\.2rem, 6vw, 4rem\)/);
    assert.match(
      css,
      /@media \(max-width: 900px\) \{[\s\S]*\.brand-house \.brand-cinematic-copy \{[\s\S]*position: absolute !important;[\s\S]*bottom: 0 !important;/,
    );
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
    assert.match(cpq, /Price when live/);
    assert.match(cpq, /Request quote/);
    assert.match(cpq, /cpq-photo-well/);
    assert.match(cpq, /disabled/);
    const sale = readSrc("../routes/sale.tsx");
    assert.match(sale, /Configure the rifle/);
    assert.doesNotMatch(sale, /Photography and descriptions follow/);
    assert.doesNotMatch(sale, /\[PLACEHOLDER/);
    const crm = readSrc("../components/crm-shell.tsx");
    assert.doesNotMatch(crm, /\[PLACEHOLDER/);
    assert.match(crm, /Clients appear when the desk is connected/);
    assert.match(crm, /Opportunities appear when the desk is connected/);
    assert.match(crm, /Activities appear when the desk is connected/);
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
    assert.match(hardy, /PRECISION CRAFTED HUNTING RIFLES/);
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
});

describe("Falcon house body", () => {
  it("puts the Falcon title on the HST hero and keeps local tabs on the page", () => {
    const falcon = readSrc("../components/falcon-house.tsx");
    const css = readSrc("../styles/falcon-house.css");
    assert.match(falcon, /className="brand-cinematic"/);
    assert.match(falcon, /className="wrap brand-cinematic-copy"/);
    assert.match(falcon, /Competition optics are Falcon Optical Systems\./);
    assert.match(falcon, /className="falcon-lede"/);
    assert.match(
      falcon,
      /We build the best optics that we can, at the very best prices that we can/,
    );
    assert.doesNotMatch(falcon, /className="falcon-intro"/);
    assert.doesNotMatch(falcon, /className="falcon-hero"/);
    assert.match(falcon, /className="title-rule"/);
    assert.match(falcon, /house-tablist/);
    assert.match(falcon, /label: "Intro"/);
    assert.match(falcon, /label: "Specifications"/);
    assert.match(falcon, /label: "Dimensions"/);
    assert.match(falcon, /label: "Reticles"/);
    assert.match(falcon, /useState<FalconTab>\("intro"\)/);
    assert.match(falcon, /type="button"/);
    assert.match(falcon, /onClick=\{\(\) => setTab\(item\.id\)\}/);
    assert.match(falcon, /falcon-marks/);
    assert.match(falcon, /JAPANESE ED GLASS/);
    assert.match(falcon, /FalconSlider/);
    assert.match(falcon, /HouseQuote/);
    assert.match(falcon, /className="falcon-also"/);
    assert.match(falcon, /exclusiveBrands/);
    assert.doesNotMatch(falcon, /T50i|reticleNote/);
    assert.doesNotMatch(falcon, /British optics house|Built to compete/);
    assert.doesNotMatch(falcon, /BrandProductLine/);
    assert.doesNotMatch(falcon, /createServerFn|_serverFn/);
    assert.match(css, /text-align: justify/);
    assert.match(css, /hyphens: none/);
    assert.match(css, /background: #ffffff/);
    assert.match(css, /gap: 72px/);
    assert.match(css, /\.house-falcon-optics \.house-quote \{[\s\S]*width: 50%/);
  });

  it("does not throw when a Falcon click hits the gated server function", () => {
    const loader = readSrc("./published-content-loader.ts");
    assert.match(loader, /export async function loadPublishedContent/);
    assert.match(loader, /Anonymous server-function requests are gated while Coming Soon is on/);
    assert.match(loader, /return staticPublishedContent\(\)/);
  });
});


import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { BRAND_TILE_SKUS } from "./brand-tile-skus.ts";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  publicUsaTextHasFormula,
  usaBuyShellPublicText,
  usaLivePriceCopy,
} from "./usa-buy-shell.ts";
import {
  CN_PRICE_COMPANY_ID,
  booksPriceAllowlist,
  publicUsaPriceBody,
  publicUsaPriceFailure,
  sellableUsaTiles,
  shapePublicUsaPriceItems,
  canonicalShelfQuoteLine,
  extendBooksPriceAllowlist,
  shapeUsaLivePrices,
  shelfKindForCategory,
  shelfProductsFromOdoo,
  shelfSpecFamily,
  SHELF_PRODUCT_FIELDS,
  usaProductShells,
  USA_TILE_PRICE_FIELDS,
  withShelfLabels,
} from "./usa-live-prices.ts";
import { matrixDefaultCodes } from "./builder-books-matrix.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const SEEDED = [
  "M12-R700SR",
  "HARDY-SS-CARBON-BLANK",
  "FS1-UMC-BLK",
  "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223",
  "CN-HST-HSTA30SRECEIVERSUITABLEFORALLBOLTFACESIZ",
  "X40iA",
  "115750-BLK",
];

describe("curated /usa live prices", () => {
  it("keeps Coming Soon on and reads sales price fields only", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.equal(CN_PRICE_COMPANY_ID, 2);
    assert.deepEqual(USA_TILE_PRICE_FIELDS, [
      "name",
      "default_code",
      "list_price",
      "company_id",
    ]);
    assert.equal(USA_TILE_PRICE_FIELDS.includes("standard_price"), false);
    assert.equal(
      USA_TILE_PRICE_FIELDS.some((field) => /cost/i.test(field)),
      false,
    );
  });

  it("prices only seeded company-2 tiles and leaves VOERE and MFT off", () => {
    const tiles = sellableUsaTiles();
    assert.deepEqual(
      tiles.map((tile) => tile.defaultCode),
      SEEDED,
    );
    assert.equal(
      tiles.some((tile) => tile.brandSlug === "voere"),
      false,
    );
    const joined = tiles
      .map(
        (tile) =>
          `${tile.brandSlug} ${tile.label} ${tile.name} ${tile.defaultCode}`,
      )
      .join("\n");
    assert.doesNotMatch(joined, /mission\s*first|\bmft\b/i);
    assert.equal(
      BRAND_TILE_SKUS.some((tile) =>
        /mission\s*first|\bmft\b/i.test(
          `${tile.brandSlug} ${tile.label} ${tile.name}`,
        ),
      ),
      false,
    );
  });

  it("keeps a positive ZAR list price for a seeded code and drops everything else", () => {
    const items = shapeUsaLivePrices([
      {
        name: "Xylo Chassis — Right Hand, Short Action Rem 700 footprint",
        default_code: "M12-R700SR",
        list_price: 18990.126,
        standard_price: 4000,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Mission First Tactical stock",
        default_code: "M12-R700SR",
        list_price: 50,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)",
        default_code: "X40iA",
        list_price: 22150,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Invented optic",
        default_code: "NOT-A-REAL-CODE",
        list_price: 10,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "MDT Chassis - DRT System - Rem 700 - SA - RH - BLK",
        default_code: "115750-BLK",
        list_price: 8800,
        company_id: [1, "Other"],
      },
      {
        name: "Mission First Tactical stock",
        default_code: "HARDY-SS-CARBON-BLANK",
        list_price: 4100,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Mission First Tactical BATTLELINK",
        default_code: "MFT-BATTLELINK",
        list_price: 999,
        company_id: [2, "Custom Nation"],
      },
    ]);
    assert.deepEqual(
      items.map((item) => [item.defaultCode, item.listPriceZar]),
      [
        ["M12-R700SR", 18990.13],
        ["X40iA", 22150],
      ],
    );
    assert.equal(items[0]?.image?.startsWith("/images/"), true);
    assert.equal(items[1]?.image, undefined);
    const body = publicUsaPriceBody(items);
    const encoded = JSON.stringify(body);
    assert.equal(body.ok, true);
    assert.equal(body.currency, "ZAR");
    assert.equal(body.companyId, 2);
    assert.equal(publicUsaTextHasFormula(encoded), false);
    assert.doesNotMatch(
      encoded,
      /standard_price|cost_price|"companyId":1|mission first|\bmft\b/i,
    );
    assert.deepEqual(
      body.items.map((item) => item.defaultCode),
      ["M12-R700SR", "X40iA"],
    );
  });

  it("reshapes public JSON and refuses a non-seed or MFT label", () => {
    const items = shapePublicUsaPriceItems([
      {
        name: "Mission First Tactical",
        defaultCode: "X40iA",
        listPriceZar: 12,
      },
      {
        name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)",
        defaultCode: "X40iA",
        listPriceZar: "22150.5",
        standard_price: 10,
      },
      { label: "Nope", defaultCode: "FAKE", listPriceZar: 40 },
    ]);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.defaultCode, "X40iA");
    assert.equal(items[0]?.listPriceZar, 22150.5);
    assert.equal("standard_price" in (items[0] || {}), false);
  });

  it("keeps a product shell for every seeded code and fills only a live price", () => {
    const held = usaProductShells([]);
    assert.deepEqual(
      held.map((shell) => shell.defaultCode),
      SEEDED,
    );
    assert.ok(
      held.every(
        (shell) => shell.label && shell.name && shell.listPriceZar === null,
      ),
    );
    assert.equal(
      held.some((shell) => shell.image),
      true,
    );
    assert.equal(
      held.some((shell) => !shell.image),
      true,
    );
    const filled = usaProductShells([
      {
        name: "Mission First Tactical",
        defaultCode: "M12-R700SR",
        listPriceZar: 10,
      },
      {
        name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)",
        defaultCode: "X40iA",
        listPriceZar: 22150,
      },
      { name: "Invented", defaultCode: "FAKE-SKU", listPriceZar: 40 },
    ]);
    assert.equal(filled.length, SEEDED.length);
    assert.equal(
      filled.find((shell) => shell.defaultCode === "M12-R700SR")?.listPriceZar,
      null,
    );
    assert.equal(
      filled.find((shell) => shell.defaultCode === "X40iA")?.listPriceZar,
      22150,
    );
    assert.equal(
      filled.some((shell) => shell.defaultCode === "FAKE-SKU"),
      false,
    );
    assert.deepEqual(
      usaProductShells([]).map((shell) => shell.defaultCode),
      SEEDED,
    );
  });

  it("reads every builder matrix code and still leaves MFT and /usa shells alone", () => {
    const codes = booksPriceAllowlist().map((tile) => tile.defaultCode);
    for (const code of matrixDefaultCodes()) {
      assert.equal(codes.includes(code), true, code);
    }
    assert.deepEqual(codes, [
      ...SEEDED,
      "FS1-UMC-TIM",
      "FS1-UMC-SON",
      "FS1-UMC-ALP",
      "FS1-UMC-PIN",
      "M12-R700SL",
      "M12-R700LR",
      "M12-R700LL",
      "HALO1-UMC-BLK",
      "HALO1-UMC-TIM",
      "HALO1-UMC-SON",
      "HALO1-UMC-ALP",
      "CORE1-UMC-CDUN",
      "CORE1-UMC-CGAP",
      "CORE1-UMC-CHO",
      "CORE1-UMC-FRG",
      "CORE1-UMC-FKB",
      "CORE1-UMC-FGG",
      "PHX105-10",
      "PHX105-11",
      "PHX105-12",
      "PHX105-31",
      "PHX105-49",
      "PHX205-10",
      "PHX205-11",
      "PHX205-12",
      "PHX205-31",
      "PHX205-49",
      "S40iB",
      "T50iB",
      "S1003",
    ]);
    assert.equal(codes.includes("PHX105-99"), false);
    assert.equal(codes.filter((code) => code === "X40iA").length, 1);
    assert.equal(codes.includes("S40iB"), true);
    assert.equal(codes.includes("HARDY-SS-BLANK"), false);
    assert.equal(codes.includes("HARDY-SS-FLUTED-BLANK"), false);
    assert.equal(
      codes.some((code) => /mission\s*first|missionfirst|\bmft\b/i.test(code)),
      false,
    );
    const items = shapeUsaLivePrices([
      {
        name: "Grayboe Flagstaff timber",
        default_code: "FS1-UMC-TIM",
        list_price: 6292.82,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Mission First Tactical stock",
        default_code: "FS1-UMC-SON",
        list_price: 6292.82,
        company_id: [2, "Custom Nation"],
      },
      {
        name: "Invented chassis",
        default_code: "M12-R700ZZ",
        list_price: 10,
        company_id: [2, "Custom Nation"],
      },
    ]);
    assert.deepEqual(
      items.map((item) => [item.defaultCode, item.listPriceZar]),
      [["FS1-UMC-TIM", 6292.82]],
    );
    const shells = readSrc("../components/usa-live-prices.tsx");
    assert.match(shells, /USA_EMPTY_SHELLS = \[0, 1, 2, 3\]/);
    assert.doesNotMatch(shells, /FS1-UMC|booksPriceAllowlist|brand-tile-skus/);
    assert.match(
      readSrc("../../server/usa-prices-api.ts"),
      /booksPriceAllowlist/,
    );
    assert.match(
      readSrc("../../scripts/usa-prices-dev.mjs"),
      /booksPriceAllowlist/,
    );
    assert.doesNotMatch(
      readSrc("../../server/usa-prices-api.ts"),
      /standard_price/,
    );
  });

  it("renders empty product shells and leaves brand tiles off the shopper face", () => {
    const page = readSrc("../components/usa-live-prices.tsx");
    const face = [
      page,
      readSrc("../components/usa-page.tsx"),
      readSrc("./usa-data.json"),
      usaBuyShellPublicText(),
    ].join("\n");
    assert.match(page, /USA_EMPTY_SHELLS = \[0, 1, 2, 3\]/);
    assert.match(page, /data-shell="empty"/);
    assert.match(page, /usa-price-grid/);
    assert.match(page, /usa-price-visual/);
    assert.match(page, /usa-price-figure/);
    assert.match(page, /priceHold/);
    assert.doesNotMatch(
      page,
      /usaProductShells|brand-tile-skus|\/api\/usa\/prices/,
    );
    assert.doesNotMatch(page, /items\.length > 0/);
    const banned = [
      ...SEEDED,
      "American Rifle",
      "ARC",
      "Hardy",
      "Grayboe",
      "IBI",
      "HST",
      "Falcon",
      "MDT",
      "VOERE",
      "Xylo",
      "Flagstaff",
      "Ultimatum",
      "[PLACEHOLDER",
    ];
    for (const word of banned) {
      assert.equal(face.includes(word), false, word);
    }
  });

  it("fail-closes with an empty list and no stand-in price", () => {
    const failure = publicUsaPriceFailure();
    assert.equal(failure.ok, false);
    assert.deepEqual(failure.items, []);
    assert.equal(failure.currency, "ZAR");
    assert.doesNotMatch(JSON.stringify(failure), /\d+\.\d{2}/);
    assert.equal(shapeUsaLivePrices(null).length, 0);
    assert.equal(
      shapePublicUsaPriceItems({ defaultCode: "X40iA", listPriceZar: 10 })
        .length,
      0,
    );
  });

  it("keeps public /usa copy and the price API free of a formula and of MFT", () => {
    const shell = usaBuyShellPublicText();
    assert.equal(publicUsaTextHasFormula(shell), false);
    assert.match(shell, /Custom Nation arranges the import/);
    assert.match(usaLivePriceCopy.body, /Prices appear on these cards when live/);
    assert.match(usaLivePriceCopy.request, /^Request a quote$/);
    assert.match(usaLivePriceCopy.received, /Request received\. We will send your quote/);
    assert.doesNotMatch(shell, /\bYou pay\b/);
    assert.doesNotMatch(shell, /\bYou buy\b/);
    assert.match(usaLivePriceCopy.currencyName, /^ZAR$/);
    assert.match(usaLivePriceCopy.unavailable, /Price when live/);
    assert.doesNotMatch(usaLivePriceCopy.unavailable, /stand-in/i);
    const files = [
      "../components/usa-page.tsx",
      "../components/usa-live-prices.tsx",
      "../routes/usa.tsx",
      "./usa-data.json",
      "../../server/usa-prices-api.ts",
    ];
    for (const rel of files) {
      const source = readSrc(rel);
      assert.equal(publicUsaTextHasFormula(source), false, rel);
      assert.doesNotMatch(source, /mission\s*first|missionfirst|\bmft\b/i, rel);
      assert.doesNotMatch(
        source,
        /odoo\.com|standard_price|workers\.dev/i,
        rel,
      );
      assert.doesNotMatch(
        source,
        /Coming Soon stays on|one South African figure|\[PLACEHOLDER|stand-in figures|The request\./i,
        rel,
      );
    }
    const shaper = readSrc("./usa-live-prices.mjs");
    assert.equal(publicUsaTextHasFormula(shaper), false);
    assert.doesNotMatch(shaper, /odoo\.com|standard_price|workers\.dev/i);
    const odoo = readSrc("../../server/odoo-cn.ts");
    const fn = odoo.slice(
      odoo.indexOf("export async function listCnUsaTilePrices"),
      odoo.indexOf("type PartnerRow"),
    );
    assert.match(fn, /CN_COMPANY_ID/);
    assert.match(fn, /USA_TILE_PRICE_FIELDS/);
    assert.match(fn, /product\.product/);
    assert.doesNotMatch(fn, /standard_price/);
    assert.match(
      readSrc("../../server/middleware/custom-nation-access.ts"),
      /handleUsaPricesApi/,
    );
    assert.match(
      readSrc("../../scripts/staff-access.mjs"),
      /\/api\/usa\/prices/,
    );
    assert.match(
      readSrc("../../src/lib/coming-soon-gate.ts"),
      /export const COMING_SOON_ONLY = true/,
    );
  });
});

describe("shelf products from company 2", () => {
  it("keeps Coming Soon on and does not read cost", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.equal(SHELF_PRODUCT_FIELDS.includes("standard_price"), false);
    assert.equal(
      SHELF_PRODUCT_FIELDS.some((field) => /cost/i.test(field)),
      false,
    );
    assert.ok(SHELF_PRODUCT_FIELDS.includes("list_price"));
    assert.ok(SHELF_PRODUCT_FIELDS.includes("public_categ_ids"));
    assert.ok(SHELF_PRODUCT_FIELDS.includes("sale_ok"));
    const api = readSrc("../../server/usa-prices-api.ts");
    assert.match(api, /listCnShelfProducts/);
    assert.match(api, /extendBooksPriceAllowlist/);
    assert.match(api, /booksPriceAllowlist/);
    assert.doesNotMatch(api, /standard_price|checkout|add to cart/i);
    const card = readSrc("../components/product-card.tsx");
    const shelf = readSrc("../components/category-shelf-page.tsx");
    assert.match(card, /Request a quote/);
    assert.match(card, /source: "shelf"/);
    assert.doesNotMatch(`${card}\n${shelf}`, /add to cart|checkout|pay online|payfast|stripe/i);
  });

  it("places a new saleable product by eCommerce category and ignores the static catalogue", () => {
    const rows = [
      {
        name: "Nightforce ATACR 7-35",
        default_code: "NF-ATACR-735",
        list_price: 84500.5,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [9],
        categ_id: [3, "All / Triggers"],
      },
      {
        name: "TriggerTech Diamond",
        default_code: "TT-DIAMOND",
        list_price: 4200,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [],
        categ_id: [4, "All / Saleable / Triggers"],
      },
      {
        name: "Precision barrel blank",
        default_code: "INT-BARREL",
        list_price: 9100,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [],
        categ_id: [11, "All / Saleable / Barrels"],
      },
      {
        name: "Carbon barrel",
        default_code: "PUB-BARREL",
        list_price: 12500,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [12],
        categ_id: [3, "All / Triggers"],
      },
      {
        name: "Ultimatum Deadline Gen 2",
        default_code: "LATE-ACTION",
        list_price: 31000,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [13],
        categ_id: [14, "All / Saleable"],
      },
      {
        name: "Ultimatum Deadline Gen 2 spare",
        default_code: "NAME-ONLY-ACTION",
        list_price: 31000,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [],
        categ_id: [14, "All / Saleable"],
      },
      {
        name: "Service labour",
        default_code: "CN-LABOUR",
        list_price: 500,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [8],
        categ_id: [5, "All / Optics"],
      },
      {
        name: "Not for sale optic",
        default_code: "NF-HIDDEN",
        list_price: 100,
        sale_ok: false,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [9],
      },
      {
        name: "Other company optic",
        default_code: "OTHER-OPTIC",
        list_price: 100,
        sale_ok: true,
        company_id: [1, "Other"],
        public_categ_ids: [9],
      },
      {
        name: "Mission First Tactical optic",
        default_code: "MFT-OPTIC",
        list_price: 100,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [9],
      },
      {
        name: "Zero price optic",
        default_code: "NF-ZERO",
        list_price: 0,
        sale_ok: true,
        company_id: [2, "Custom Nation"],
        public_categ_ids: [9],
      },
    ];
    const categories = [
      { id: 9, name: "Optics" },
      { id: 8, name: "Services" },
      { id: 12, name: "Barrels" },
      { id: 13, name: "Actions" },
    ];
    const shelf = shelfProductsFromOdoo(rows, categories);
    assert.deepEqual(
      shelf.map((item) => [item.defaultCode, item.shelf, item.listPriceZar, item.category]),
      [
        ["NF-ATACR-735", "optics", 84500.5, "Optics"],
        ["PUB-BARREL", "barrels", 12500, "Barrels"],
        ["LATE-ACTION", "actions", 31000, "Actions"],
      ],
    );
    assert.equal(
      shelf.some((item) => item.defaultCode === "TT-DIAMOND" || item.defaultCode === "INT-BARREL" || item.defaultCode === "NAME-ONLY-ACTION"),
      false,
    );
    assert.equal(shelfKindForCategory("Barreled Actions"), "barreled-actions");
    assert.equal(shelfKindForCategory("All / Barrels"), "barrels");
    assert.equal(shelfKindForCategory("Go Custom"), null);

    const extended = extendBooksPriceAllowlist(shelf);
    assert.equal(extended[0]?.defaultCode, "M12-R700SR");
    assert.equal(extended.at(-1)?.defaultCode, "LATE-ACTION");
    assert.equal(extended.filter((tile) => tile.defaultCode === "X40iA").length, 1);
    assert.deepEqual(
      booksPriceAllowlist().map((tile) => tile.defaultCode).includes("NF-ATACR-735"),
      false,
    );

    const priced = shapeUsaLivePrices(
      [
        {
          name: "Nightforce ATACR 7-35",
          default_code: "NF-ATACR-735",
          list_price: 86000,
          company_id: [2, "Custom Nation"],
        },
      ],
      extended,
    );
    assert.equal(
      priced.find((item) => item.defaultCode === "NF-ATACR-735")?.listPriceZar,
      86000,
    );
    assert.equal(
      shapeUsaLivePrices([
        {
          name: "Nightforce ATACR 7-35",
          default_code: "NF-ATACR-735",
          list_price: 86000,
          company_id: [2, "Custom Nation"],
        },
      ]).some((item) => item.defaultCode === "NF-ATACR-735"),
      false,
    );
    const body = publicUsaPriceBody(priced, extended);
    const tagged = withShelfLabels(body.items, shelf);
    const card = tagged.find((item) => item.defaultCode === "NF-ATACR-735");
    assert.equal(card?.shelf, "optics");
    assert.equal(card?.listPriceZar, 86000);
    assert.doesNotMatch(JSON.stringify(tagged), /standard_price|odoo\.com/i);

    const line = canonicalShelfQuoteLine([
      { name: "Nightforce ATACR 7-35", code: "NF-ATACR-735", qty: 9 },
    ]);
    assert.deepEqual(line, { name: "Nightforce ATACR 7-35", code: "NF-ATACR-735", qty: 1 });
    assert.equal(canonicalShelfQuoteLine([{ name: "Mission First Tactical", code: "NF-ATACR-735" }]), null);
    assert.equal(canonicalShelfQuoteLine([{ name: "Nightforce", code: "NF-ATACR-735" }, { name: "extra", code: "X" }]), null);
    assert.equal(shelfSpecFamily("optics"), "optics");
    assert.equal(shelfSpecFamily("checkout"), "");
  });

  it("keeps a late eCommerce Actions product and ignores an internal barrel category", () => {
    const early = Array.from({ length: 400 }, (_, index) => ({
      name: `Alpha product ${String(index).padStart(3, "0")}`,
      default_code: `EARLY-${index}`,
      list_price: 100,
      sale_ok: true,
      company_id: [2, "Custom Nation"],
      public_categ_ids: [] as number[],
      categ_id: [11, "All / Saleable / Barrels"],
    }));
    const late = {
      name: "Ultimatum Deadline Gen 2",
      default_code: "LATE-ACTION",
      list_price: 31000,
      sale_ok: true,
      company_id: [2, "Custom Nation"] as [number, string],
      public_categ_ids: [13],
      categ_id: [14, "All / Saleable"],
    };
    const shelf = shelfProductsFromOdoo([...early, late], [{ id: 13, name: "Actions" }]);
    assert.deepEqual(
      shelf.map((item) => item.defaultCode),
      ["LATE-ACTION"],
    );
    assert.equal(shelf[0]?.shelf, "actions");
    const loader = readSrc("../../server/odoo-cn.ts");
    const shelfStart = loader.indexOf("async function listShelfEcommerceCategories");
    const shelfLoader = loader.slice(shelfStart, loader.indexOf("type PartnerRow", shelfStart));
    assert.match(shelfLoader, /public_categ_ids", "in", categoryIds/);
    assert.match(shelfLoader, /offset: page \* SHELF_PAGE_SIZE/);
    assert.doesNotMatch(shelfLoader, /order: "name asc"/);
    assert.doesNotMatch(shelfLoader, /fields\.filter\(\(\(field\) => field !== "public_categ_ids"\)/);
    const dev = readSrc("../../scripts/usa-prices-dev.mjs");
    const devShelf = dev.slice(dev.indexOf("async function readShelf"));
    assert.match(devShelf, /public_categ_ids", "in"/);
    assert.doesNotMatch(devShelf, /order: "name asc"/);
  });

  it("merges a priced Odoo card onto the shelf without a checkout", () => {
    const shelf = readSrc("./category-shelf.ts");
    const page = readSrc("../components/category-shelf-page.tsx");
    assert.match(shelf, /export function mergeShelfCards/);
    assert.match(page, /\/api\/usa\/prices/);
    assert.match(page, /kind/);
    assert.doesNotMatch(`${shelf}\n${page}`, /add to cart|checkout|pay online|payfast|stripe/i);
  });
});

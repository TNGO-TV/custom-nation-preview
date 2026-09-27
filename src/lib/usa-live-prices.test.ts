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
  shapeUsaLivePrices,
  usaProductShells,
  USA_TILE_PRICE_FIELDS,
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

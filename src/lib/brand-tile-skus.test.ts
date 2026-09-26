import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BRAND_TILE_SKUS,
  brandSlugForTileCode,
  brandTileForSlug,
  canonicalBrandTileLines,
  quoteLineCode,
} from "./brand-tile-skus.ts";

const SEEDED = {
  "american-rifle-company": "M12-R700SR",
  hardy: "HARDY-SS-CARBON-BLANK",
  grayboe: "FS1-UMC-BLK",
  "international-barrels": "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223",
  "hst-mechanik": "CN-HST-HSTA30SRECEIVERSUITABLEFORALLBOLTFACESIZ",
  "falcon-optics": "X40iA",
  mdt: "115750-BLK",
} as const;

describe("company-2 brand tile seed", () => {
  it("uses the seeded default_codes and leaves VOERE without one", () => {
    assert.equal(BRAND_TILE_SKUS.length, 8);
    for (const [slug, code] of Object.entries(SEEDED)) {
      const tile = brandTileForSlug(slug);
      assert.equal(tile?.defaultCode, code, slug);
      assert.ok(tile?.name, slug);
      assert.equal(brandSlugForTileCode(code), slug);
    }
    assert.equal(brandTileForSlug("voere")?.defaultCode, null);
    assert.equal(brandTileForSlug("voere")?.name, "");
    assert.equal(brandTileForSlug("voere")?.status, "NO_ODOO_SKU");
    assert.equal(brandSlugForTileCode("VOERE-INVENTED"), null);
  });

  it("canonicalises a tile line and drops invented codes", () => {
    assert.deepEqual(
      canonicalBrandTileLines([
        { name: "client label", code: " X40iA ", qty: 2 },
        { name: "nope", code: "NOT-A-REAL-CODE" },
        { name: "again", default_code: "X40iA" },
      ]),
      [{ name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)", code: "X40iA", qty: 2 }],
    );
    assert.deepEqual(
      canonicalBrandTileLines([{ sku: "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223", qty: 0 }]),
      [
        {
          name: "Ultimatum Deadline Gen 2 — Short Action - Right - .223/.308/Reg Mag - Repeater",
          code: "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223",
          qty: 1,
        },
      ],
    );
    assert.deepEqual(canonicalBrandTileLines([{ code: null }, { name: "VOERE" }]), []);
    assert.equal(quoteLineCode({ sku: "", default_code: " 115750-BLK " }), "115750-BLK");
    assert.equal(quoteLineCode({ code: "X40iA", sku: "OTHER" }), "X40iA");
  });
});

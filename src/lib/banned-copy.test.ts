import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkBannedCopy } from "./banned-copy.ts";

describe("unified banned-copy guardrails", () => {
  it("rejects Price on request, by hand, Makers, and Grayboe Eagle across CMS and Store", () => {
    assert.ok(checkBannedCopy("Price on request for this action", "cms").length > 0);
    assert.ok(checkBannedCopy("Built by hand in South Africa", "cms").length > 0);
    assert.ok(checkBannedCopy("Our partner Makers build chassis", "cms").length > 0);
    assert.ok(checkBannedCopy("Grayboe Eagle rifle stock", "cms").length > 0);
    assert.ok(checkBannedCopy("Grayboe Eagle", "store").length > 0);
  });

  it("rejects public pricing build-up terms (VAT, duty, ad valorem, margin, FX)", () => {
    assert.ok(checkBannedCopy("Includes 15% VAT and import duty", "cms").length > 0);
    assert.ok(checkBannedCopy("Ad valorem surcharge applies", "store").length > 0);
    assert.ok(checkBannedCopy("Margin multiplier 1.35x", "usa").length > 0);
  });

  it("blocks stock language on Store and CMS, allows boolean Available in the US on /usa, blocks numeric stock counts everywhere", () => {
    assert.ok(checkBannedCopy("In stock ready to ship", "store").length > 0);
    assert.ok(checkBannedCopy("Out of stock", "store").length > 0);
    assert.ok(checkBannedCopy("4 in stock", "usa").length > 0);
    assert.ok(checkBannedCopy("12 units available", "usa").length > 0);
    assert.deepEqual(checkBannedCopy("Available in the US · Get Quote", "usa"), []);
  });

  it("allows clean firearms terminology such as left-handed and Get Quote", () => {
    assert.deepEqual(checkBannedCopy("Left-handed short action chassis · Get Quote", "store"), []);
    assert.deepEqual(checkBannedCopy("Precision CNC-machined titanium receiver", "cms"), []);
  });
});

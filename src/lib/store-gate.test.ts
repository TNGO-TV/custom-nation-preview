import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isStaffPreviewOnlyPath, publicShouldNotFound, publicShouldRedirect } from "./coming-soon-gate.ts";
import { HIDDEN_PATHS } from "./public-seo.ts";

describe("store stays hidden while it is built (25 Nov 2026)", () => {
  it("is a 404 for the public, on every store path", () => {
    for (const path of ["/store", "/store/", "/store/optics", "/store/optics/some-product", "/store/cart"]) {
      assert.equal(isStaffPreviewOnlyPath(path), true, path);
      assert.equal(publicShouldNotFound(path), true, path);
      assert.equal(publicShouldNotFound(path, false), true, path);
    }
  });
  it("opens for signed-in staff and never bounces them to the wall", () => {
    for (const path of ["/store", "/store/optics", "/store/optics/some-product"]) {
      assert.equal(publicShouldNotFound(path, true), false, path);
      assert.equal(publicShouldRedirect(path, true), false, path);
    }
  });
  it("does not catch look-alike paths", () => {
    assert.equal(isStaffPreviewOnlyPath("/stores"), false);
    assert.equal(isStaffPreviewOnlyPath("/storefront"), false);
  });
  it("is disallowed in robots.txt and kept out of the index", () => {
    assert.ok(HIDDEN_PATHS.includes("/store" as never));
  });
});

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
  it("is not named in robots.txt while hidden (that would advertise it)", () => {
    assert.ok(!HIDDEN_PATHS.includes("/store" as never));
  });
});

describe("the store API is gated the same way (25 Nov 2026)", () => {
  it("public reads 404, staff reads 200, while /store is staff preview only", async () => {
    // A computed specifier keeps tsc from type-checking the JavaScript test double.
    const double = "../../scripts/d1-sqlite.mjs";
    const { storeD1 } = (await import(double)) as { storeD1: () => Promise<unknown> };
    const { handleStoreApi } = await import("../../server/store-api.ts");
    const db = (await storeD1()) as D1Database;
    for (const path of ["/api/store/products", "/api/store/products/some-product"]) {
      const response = await handleStoreApi(path, new Request(`https://customnation.co.za${path}`), { db, staff: null });
      assert.equal(response?.status, 404, path);
    }
    const staff = await handleStoreApi("/api/store/products", new Request("https://customnation.co.za/api/store/products"), {
      db,
      staff: { email: "staff@example.invalid" },
    });
    assert.equal(staff?.status, 200);
  });
  it("staff store pages get an x-robots-tag noindex header from the Worker (the public just gets a plain 404)", async () => {
    const { readFileSync } = await import("node:fs");
    const middleware = readFileSync(new URL("../../server/middleware/custom-nation-access.ts", import.meta.url), "utf8");
    assert.match(middleware, /const storeStaff = isStaffPreviewOnlyPath\(path\) && Boolean\(staffUser\(request, authEnv\)\);/);
    assert.match(middleware, /storeStaff[^\n]*\n\s*result\.headers\.set\("x-robots-tag", "noindex, nofollow"\)/);
  });
});

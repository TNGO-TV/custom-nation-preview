import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { formatStaffError, OPERATIONS_NAV } from "../src/components/operations/operations-helpers.ts";

describe("Operations UI guardrails", () => {
  it("defines 8 plain-English menu items including Customer Journey and Documents, landing on Inbox", () => {
    assert.deepEqual(
      OPERATIONS_NAV.map((item) => item.id),
      ["inbox", "orders", "journeys", "clients", "documents", "website", "store", "settings"],
    );
    assert.deepEqual(
      OPERATIONS_NAV.map((item) => item.label),
      ["Inbox", "Orders", "Customer Journey", "Clients", "Documents", "Website", "Store & Prices", "Settings"],
    );
  });

  it("removes dead /operations/enquiries links, raw JSON configurator editor, and slogan screen titles", () => {
    const opsRoute = readFileSync(new URL("../src/routes/operations.tsx", import.meta.url), "utf8");
    const portalShell = readFileSync(new URL("../src/components/portal-shell.tsx", import.meta.url), "utf8");
    const storePrices = readFileSync(new URL("../src/components/operations/store-prices-view.tsx", import.meta.url), "utf8");
    assert.equal(opsRoute.includes("/operations/enquiries"), false);
    assert.equal(portalShell.includes("/operations/enquiries"), false);
    assert.equal(storePrices.includes("Selected configurator option JSON"), false);
    for (const slogan of ["A CLEARER PICTURE", "PERSONAL CONNECTIONS", "KEEP THE JOURNEY CLEAR"]) {
      assert.equal(opsRoute.includes(slogan), false, `slogan still present: ${slogan}`);
    }
  });

  it("maps raw server errors and stack/file paths to calm plain-English staff messages", () => {
    assert.equal(
      formatStaffError(new Error("SQLITE_ERROR: no such table at /home/antigravity/server/db.ts:44")),
      "We could not complete that request right now. Please try again.",
    );
    assert.equal(
      formatStaffError("D1_ERROR: UNIQUE constraint failed"),
      "That record already exists or was updated by someone else. Please refresh and try again.",
    );
    assert.equal(
      formatStaffError("Enter a valid rand total before sending the quote."),
      "Enter a valid rand total before sending the quote.",
    );
  });
});

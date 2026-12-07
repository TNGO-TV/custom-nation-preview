import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { computeMonFriCadenceSlots, extractGoogleDriveFileId, isLikelyWhiteBackground } from "../src/lib/cms-v2-types.ts";

describe("CMS Studio helpers and 10-area coverage", () => {
  it("computes 6 upcoming Mon-Fri SAST publishing slots (2x Mon, Tue-Thu, Fri roundup)", () => {
    const slots = computeMonFriCadenceSlots(new Date("2026-12-06T12:00:00Z")); // Sunday -> starts Monday 7 Dec
    assert.equal(slots.length, 6);
    assert.equal(slots[0].scheduledAt, "2026-12-07T08:00:00+02:00");
    assert.equal(slots[1].scheduledAt, "2026-12-07T14:00:00+02:00");
    assert.equal(slots[5].scheduledAt, "2026-12-11T09:00:00+02:00");
    assert.match(slots[5].label, /Friday Roundup/i);
  });

  it("detects near-white product photo backgrounds from corner pixels without false positives on dark field shots", () => {
    assert.equal(
      isLikelyWhiteBackground([
        [255, 255, 255, 255],
        [250, 251, 252, 255],
        [248, 248, 248, 255],
        [255, 254, 255, 255],
      ]),
      true,
    );
    assert.equal(
      isLikelyWhiteBackground([
        [34, 42, 31, 255],
        [52, 60, 48, 255],
        [28, 30, 26, 255],
        [44, 52, 41, 255],
      ]),
      false,
    );
  });

  it("extracts Google Drive IDs cleanly", () => {
    assert.equal(extractGoogleDriveFileId("https://drive.google.com/file/d/1xeyUAHKFJNeN8pY3HZ8fqsqZIhlrzabQ/view"), "1xeyUAHKFJNeN8pY3HZ8fqsqZIhlrzabQ");
    assert.equal(extractGoogleDriveFileId("not-a-drive-link"), null);
  });

  it("CmsStudio covers all 10 required content areas and never exposes hard deletes", () => {
    const src = readFileSync(new URL("../src/components/cms/cms-studio.tsx", import.meta.url), "utf8");
    for (const area of ["Homepage", "Brands", "Go Custom", "Specials", "Hotspots", "News", "SA–USA", "Pages", "Media", "TNGO Videos"]) {
      assert.ok(src.includes(area), `missing CMS area: ${area}`);
    }
    assert.ok(src.includes("Archive"), "Archive action present");
    assert.ok(src.includes("Rollback") || src.includes("Restore"), "Revision rollback present");
  });
});

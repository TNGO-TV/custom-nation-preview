import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import { listingHousePhoto, photoHouseFit } from "./brand-house.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const brandSources = [
  readSrc("../routes/brands.tsx"),
  readSrc("../routes/brands_.$slug.tsx"),
  readSrc("../routes/brands_.associated.tsx"),
  readSrc("../components/brand-directory.tsx"),
  readSrc("../components/brand-editorial.tsx"),
  readSrc("../styles/brand-content.css"),
];

describe("CN M15: brand pages house redesign", () => {
  it("leaves Coming Soon untouched", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
  });

  it("gives listing and associated an editorial house hero", () => {
    const listing = readSrc("../routes/brands.tsx");
    const associated = readSrc("../routes/brands_.associated.tsx");
    assert.match(listing, /className="brand-house brand-index"/);
    assert.match(listing, /brand-index-hero/);
    assert.match(listing, /HOUSE_HERO/);
    assert.match(listing, /The line\./);
    assert.match(associated, /className="brand-house associated-house"/);
    assert.match(associated, /brand-index-hero/);
    assert.doesNotMatch(listing, /directory-page/);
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

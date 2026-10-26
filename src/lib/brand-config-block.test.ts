import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import { MDT_MODELS } from "./rifle-builder.ts";
import { matchingListPrice, type CompanyPriceRow } from "./brand-config-price.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

describe("brand page configurators", () => {
  it("keeps Coming Soon off (site live) and leaves the customise badges off", () => {
    assert.equal(COMING_SOON_ONLY, false);
    const steps = readSrc("../components/rifle-builder-steps.tsx");
    assert.doesNotMatch(steps, /photo-tile-no|colour-tile-no/);
  });

  it("quotes from the house on Grayboe, Kroseg, MDT and Hardy", () => {
    // GrayboeStockBlock was never mounted and was deleted in the clean-up (26 Oct 2026); Grayboe quotes through HouseQuote.
    const grayboe = readSrc("../components/grayboe-house.tsx");
    assert.doesNotMatch(grayboe, /GrayboeStockBlock/);
    assert.match(grayboe, /<HouseQuote/);
    assert.match(grayboe, /source="grayboe-house"/);
    const kroseg = readSrc("../components/kroseg-house.tsx");
    assert.match(kroseg, /id="quote"/);
    assert.match(kroseg, /COLOURS AVAILABLE/);
    assert.doesNotMatch(kroseg, /KrosegStockBlock|KrosegPrice|totalZar|listPrice/);
    // MDT page follows the Figma master (106:26): copy in mdt-page.ts, quote form kept.
    const mdt = readSrc("../components/mdt-house.tsx");
    const mdtCopy = readSrc("./mdt-page.ts");
    assert.doesNotMatch(mdt, /MdtChassisBlock|Talk to us about MDT|HousePhotoScroller|BrandProductLine/);
    assert.match(mdt, /source: "mdt-house"/);
    assert.match(mdt, /<HouseOverview \{\.\.\.mdtOverview\} \/>/);
    assert.match(mdtCopy, /A PASSION FOR\\nPRECISION & INNOVATION/);
    assert.match(mdtCopy, /The end result was/);
    assert.doesNotMatch(mdtCopy, /The end results was|better value and better accuracy|MDT TAC chassis systems/);
    assert.match(readSrc("../components/hardy-house.tsx"), /id="quote"/);
    assert.match(readSrc("./hardy-house.ts"), /Project X Carbon Hunter/);
    assert.doesNotMatch(readSrc("../components/hardy-house.tsx"), /HardyStockBlock/);
    assert.doesNotMatch(readSrc("../styles.css"), /grayboe-stock-block\.css/);
    assert.doesNotMatch(readSrc("../styles/deferred.css"), /grayboe-stock-block\.css/);
  });

  it("drops tile codes on the Grayboe house; the dead stock blocks are gone", () => {
    assert.doesNotMatch(readSrc("../components/grayboe-house.tsx"), /GB-\d|photo-tile-no|colour-tile-no/);
    for (const file of [
      "../components/grayboe-stock-block.tsx",
      "../components/hardy-stock-block.tsx",
      "../components/kroseg-stock-block.tsx",
      "../styles/grayboe-stock-block.css",
    ])
      assert.equal(existsSync(new URL(file, import.meta.url)), false, file);
  });

  it("keeps HNT26 colours on the live builder list", () => {
    const hnt = MDT_MODELS.find((model) => model.id === "hnt26");
    assert.deepEqual(hnt?.colours?.map((colour) => colour.name), ["Black Carbon Fibre", "Cobalt Green"]);
  });

  it("prices Kroseg and Hardy only from a matching company-2 row", () => {
    const row = (name: string, listPriceZar = 100): CompanyPriceRow => ({
      defaultCode: "X",
      listPriceZar,
      name,
      companyId: 2,
    });
    assert.equal(matchingListPrice([], /kroseg/i, ["Hunter", "Forest"]).kind, "absent");
    assert.equal(matchingListPrice([row("Kroseg Hunter Forest")], /kroseg/i, ["Hunter", "Forest"]).kind, "priced");
    assert.equal(
      matchingListPrice([row("Kroseg Hunter Forest"), row("Kroseg Hunter Tundra")], /kroseg/i, ["Hunter"]).kind,
      "quote",
    );
    assert.equal(matchingListPrice([row("Hardy suppressor")], /hardy/i, ["Hybrid"]).kind, "quote");
    const project = matchingListPrice(
      [row("Hardy Project X Hunter", 20), row("Hardy Project X", 10)],
      /hardy/i,
      ["Project X"],
      (name) => !/hunter|carbon/i.test(name),
    );
    assert.deepEqual(project, { kind: "priced", totalZar: 10 });
  });
});

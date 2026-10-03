import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import { MDT_MODELS } from "./rifle-builder.ts";
import { matchingListPrice, type CompanyPriceRow } from "./brand-config-price.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

describe("brand page configurators", () => {
  it("keeps Coming Soon on and leaves the customise badges off", () => {
    assert.equal(COMING_SOON_ONLY, true);
    const steps = readSrc("../components/rifle-builder-steps.tsx");
    assert.doesNotMatch(steps, /photo-tile-no|colour-tile-no/);
  });

  it("mounts a config block on Grayboe, Kroseg, and Hardy", () => {
    assert.match(readSrc("../components/grayboe-house.tsx"), /<GrayboeStockBlock \/>/);
    const kroseg = readSrc("../components/kroseg-house.tsx");
    assert.match(kroseg, /id="quote"/);
    assert.match(kroseg, /COLOURS AVAILABLE/);
    assert.doesNotMatch(kroseg, /KrosegStockBlock|KrosegPrice|totalZar|listPrice/);
    assert.doesNotMatch(readSrc("../components/mdt-house.tsx"), /MdtChassisBlock|Talk to us about MDT|HousePhotoScroller|BrandProductLine/);
    assert.match(readSrc("../components/mdt-house.tsx"), /<span className="red-line" \/>\s*MDT/);
    assert.doesNotMatch(readSrc("../components/mdt-house.tsx"), /Precision chassis, built for the shot/);
    assert.doesNotMatch(readSrc("../components/mdt-house.tsx"), /mdt-story-lead/);
    assert.match(readSrc("../components/mdt-house.tsx"), /source: "mdt-house"/);
    assert.match(readSrc("../components/mdt-house.tsx"), /mdtProducts\.map/);
    assert.doesNotMatch(readSrc("../components/mdt-house.tsx"), /better value and better accuracy/);
    assert.match(readSrc("../components/mdt-house.tsx"), /<h1>MDT TAC chassis systems<\/h1>/);
    assert.match(readSrc("../components/mdt-house.tsx"), /A passion for precision & Innovation/);
    assert.match(readSrc("../components/mdt-house.tsx"), /The end result was/);
    assert.doesNotMatch(readSrc("../components/mdt-house.tsx"), /The end results was/);
    assert.match(readSrc("../components/hardy-house.tsx"), /id="quote"/);
    assert.match(readSrc("./hardy-house.ts"), /Project X Carbon Hunter/);
    assert.doesNotMatch(readSrc("../components/hardy-house.tsx"), /HardyStockBlock/);
    assert.match(readSrc("../styles.css"), /grayboe-stock-block\.css/);
  });

  it("drops tile codes and keeps Grayboe inlets", () => {
    const grayboe = readSrc("../components/grayboe-stock-block.tsx");
    assert.match(grayboe, /GRAYBOE_MODELS/);
    assert.match(grayboe, /Rem 700 \/ 700 Clone Short Action/);
    assert.match(grayboe, /Savage 110 Long Action/);
    assert.doesNotMatch(grayboe, /GB-\d|photo-tile-no|colour-tile-no/);
    const css = readSrc("../styles/grayboe-stock-block.css");
    assert.match(css, /object-fit:\s*contain/);
    assert.match(css, /border:\s*1px solid #e4e0d6/);
    assert.doesNotMatch(css, /box-shadow:\s*inset/);
  });

  it("uses the MDT catalogue colours and the main action list, with no Glass", () => {
    const mdt = readSrc("../components/mdt-chassis-block.tsx");
    assert.match(mdt, /MDT_MODELS/);
    assert.match(mdt, /ACTION_BRANDS/);
    assert.match(mdt, /ACTION_MODELS/);
    assert.doesNotMatch(mdt, /ACCESSORIES|Falcon|Glass/);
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

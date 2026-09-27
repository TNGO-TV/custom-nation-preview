import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  CN_QUOTE_COMPANY_ID,
  codeForBuilderLineName,
  CPQ_PRICE_HOLD,
  formatZar,
  priceConfiguratorLines,
  priceForBuild,
} from "./configurator-price.ts";
import { emptyBuild, specLabel } from "./rifle-builder.ts";
import { publicUsaTextHasFormula } from "./usa-buy-shell.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const grayboe = {
  defaultCode: "FS1-UMC-BLK",
  listPriceZar: 1000.1,
  companyId: 2,
  name: "Grayboe Flagstaff — Right Hand Universal - fits Proof Research Sendero and smaller contours Black",
};
const falcon = {
  defaultCode: "X40iA",
  listPriceZar: 2500.2,
  companyId: 2,
  name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)",
};

describe("configurator company-2 price", () => {
  it("leaves Coming Soon on", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.equal(CN_QUOTE_COMPANY_ID, 2);
    assert.equal(CPQ_PRICE_HOLD, "Price when live");
  });

  it("holds unless every selected line is an exact seeded product", () => {
    assert.equal(codeForBuilderLineName("Grayboe Flagstaff · Black"), null);
    assert.equal(codeForBuilderLineName("Grayboe Flagstaff UMC Black"), "FS1-UMC-BLK");
    assert.equal(codeForBuilderLineName("  falcon x40i ultra elr 5-40x56 "), "X40iA");
    assert.equal(codeForBuilderLineName("X40iA"), null);

    assert.equal(priceConfiguratorLines([], [grayboe, falcon]).state, "hold");
    assert.equal(priceConfiguratorLines([{ name: "Grayboe Flagstaff · Black" }], [grayboe]).state, "hold");
    assert.equal(
      priceConfiguratorLines([{ name: "Grayboe Flagstaff UMC Black" }], [{ ...grayboe, companyId: 1 }]).state,
      "hold",
    );
    assert.equal(
      priceConfiguratorLines([{ name: "Grayboe Flagstaff UMC Black" }], [{ ...grayboe, listPriceZar: 0 }]).state,
      "hold",
    );
    assert.equal(
      priceConfiguratorLines([{ name: "Grayboe Flagstaff UMC Black" }], [{ ...grayboe, companyId: [2, "Custom Nation"] }])
        .state,
      "live",
    );
    assert.equal(
      priceConfiguratorLines(
        [{ name: "Grayboe Flagstaff UMC Black" }, { name: "Grayboe Flagstaff · Black" }],
        [grayboe, falcon],
      ).state,
      "hold",
    );
    assert.equal(
      priceConfiguratorLines(
        [{ name: "Grayboe Flagstaff UMC Black" }, { name: "Grayboe Flagstaff UMC Black" }],
        [grayboe],
      ).state,
      "hold",
    );

    const live = priceConfiguratorLines(
      [{ name: "Grayboe Flagstaff UMC Black" }, { name: "Falcon X40i Ultra ELR 5-40x56" }],
      [grayboe, falcon],
    );
    assert.equal(live.state, "live");
    if (live.state === "live") assert.equal(Math.round(live.totalZar * 100), 350030);
    assert.equal(live.currency, "ZAR");
  });

  it("holds a real builder selection that is not the seeded sku", () => {
    const build = { ...emptyBuild(), stockFamily: "grayboe", stockModel: "flagstaff", stockColour: "black" };
    assert.equal(priceForBuild(build, [grayboe]).state, "hold");
    assert.equal(priceForBuild(emptyBuild(), [grayboe, falcon]).state, "hold");
    assert.equal(specLabel("accessories"), "Glass");
    assert.equal(specLabel("stock"), "Stock");
  });

  it("drops a blocked product name even when the code is seeded", () => {
    const blocked = priceConfiguratorLines([{ name: "Grayboe Flagstaff UMC Black" }], [
      { ...grayboe, name: "Mission First Tactical stock" },
    ]);
    assert.equal(blocked.state, "hold");
  });

  it("formats rand without a public formula", () => {
    const figure = formatZar(18990.13);
    assert.match(figure, /18[\s\u00a0\u202f]?990/);
    assert.equal(publicUsaTextHasFormula(`${figure}\n${CPQ_PRICE_HOLD}\nPrice · ZAR`), false);
    assert.doesNotMatch(figure, /duty|vat|margin/i);
  });

  it("keeps shopper configurator copy free of placeholder chrome, formula, and MFT", () => {
    const files = [
      "../components/cpq-shell.tsx",
      "../components/rifle-configurator.tsx",
      "../routes/sale.tsx",
      "../styles/cpq-shell.css",
    ];
    for (const rel of files) {
      const source = readSrc(rel);
      if (!rel.endsWith(".css")) assert.equal(publicUsaTextHasFormula(source), false, rel);
      assert.doesNotMatch(source, /\[PLACEHOLDER/i, rel);
      assert.doesNotMatch(source, /Photography and descriptions follow/i, rel);
      assert.doesNotMatch(source, /Quoted later/i, rel);
      assert.doesNotMatch(source, /mission\s*first|missionfirst|\bmft\b/i, rel);
      assert.doesNotMatch(source, /odoo\.com|workers\.dev|standard_price/i, rel);
    }
    const shell = readSrc("../components/cpq-shell.tsx");
    assert.match(shell, /Price when live/);
    assert.match(shell, /Request quote/);
    assert.match(shell, /cpq-photo-well/);
    assert.match(shell, /disabled/);
    const rifle = readSrc("../components/rifle-configurator.tsx");
    assert.match(rifle, /CpqPriceCard/);
    assert.match(rifle, /\/api\/quote/);
    assert.match(rifle, /specLabel/);
    assert.match(readSrc("../components/usa-live-prices.tsx"), /USA_EMPTY_SHELLS = \[0, 1, 2, 3\]/);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
  });
});

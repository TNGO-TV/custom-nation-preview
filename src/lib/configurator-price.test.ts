import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import { matrixDefaultCodes } from "./builder-books-matrix.ts";
import {
  CN_QUOTE_COMPANY_ID,
  codesForBuild,
  CPQ_PRICE_HOLD,
  formatZar,
  priceForBuild,
} from "./configurator-price.ts";
import { buildLines, emptyBuild, specFamilyFromBuild, specLabel, type RifleBuild } from "./rifle-builder.ts";
import { rifleQuoteRequestBody } from "./rifle-quote-body.ts";
import { publicUsaTextHasFormula } from "./usa-buy-shell.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

function flagstaff(
  colour: string,
  extra: Partial<RifleBuild> = {},
): RifleBuild {
  return {
    ...emptyBuild(),
    stockFamily: "grayboe",
    stockModel: "flagstaff",
    stockColour: colour,
    ...extra,
  };
}

function row(code: string, price: number, extra: Record<string, unknown> = {}) {
  return {
    defaultCode: code,
    listPriceZar: price,
    companyId: 2,
    name: "Books product",
    ...extra,
  };
}

describe("configurator company-2 price", () => {
  it("leaves Coming Soon on", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.equal(CN_QUOTE_COMPANY_ID, 2);
    assert.equal(CPQ_PRICE_HOLD, "Price when live");
    assert.deepEqual(matrixDefaultCodes(), [
      "FS1-UMC-BLK",
      "FS1-UMC-TIM",
      "FS1-UMC-SON",
      "FS1-UMC-ALP",
      "FS1-UMC-PIN",
      "M12-R700SR",
      "M12-R700SL",
      "M12-R700LR",
      "M12-R700LL",
    ]);
    assert.equal(
      matrixDefaultCodes().some((code) =>
        /mission\s*first|missionfirst|\bmft\b/i.test(code),
      ),
      false,
    );
  });

  it("maps Flagstaff colours to verified codes and holds an unknown colour", () => {
    assert.deepEqual(codesForBuild(flagstaff("black")), ["FS1-UMC-BLK"]);
    assert.deepEqual(codesForBuild(flagstaff("timber")), ["FS1-UMC-TIM"]);
    assert.deepEqual(codesForBuild(flagstaff("sonoran")), ["FS1-UMC-SON"]);
    assert.deepEqual(codesForBuild(flagstaff("alpine")), ["FS1-UMC-ALP"]);
    assert.deepEqual(codesForBuild(flagstaff("pine")), ["FS1-UMC-PIN"]);
    assert.equal(codesForBuild(flagstaff("")), null);
    assert.equal(codesForBuild(flagstaff("Black")), null);
    assert.equal(codesForBuild(flagstaff("crimson")), null);
    assert.equal(
      codesForBuild({
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "halo",
        stockColour: "black",
      }),
      null,
    );
    assert.equal(
      codesForBuild({
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "phoenix-2",
        stockColour: "black-web",
      }),
      null,
    );

    const live = priceForBuild(flagstaff("black"), [
      row("FS1-UMC-BLK", 5148.67),
    ]);
    assert.equal(live.state, "live");
    if (live.state === "live")
      assert.equal(Math.round(live.totalZar * 100), 514867);
    assert.equal(live.currency, "ZAR");

    const timber = priceForBuild(flagstaff("timber"), [
      row("FS1-UMC-TIM", 6292.82, { default_code: "FS1-UMC-TIM" }),
    ]);
    assert.equal(timber.state, "live");
    if (timber.state === "live")
      assert.equal(Math.round(timber.totalZar * 100), 629282);

    assert.equal(
      priceForBuild(flagstaff("crimson"), [row("FS1-UMC-BLK", 5148.67)]).state,
      "hold",
    );
    assert.equal(
      priceForBuild(emptyBuild(), [row("FS1-UMC-BLK", 5148.67)]).state,
      "hold",
    );
    assert.equal(
      priceForBuild(flagstaff("black"), [
        { ...row("FS1-UMC-BLK", 5148.67), companyId: 1 },
      ]).state,
      "hold",
    );
    assert.equal(
      priceForBuild(flagstaff("black"), [{ ...row("FS1-UMC-BLK", 0) }]).state,
      "hold",
    );
    assert.equal(
      priceForBuild(flagstaff("black"), [
        { ...row("FS1-UMC-BLK", 5148.67), companyId: [2, "Custom Nation"] },
      ]).state,
      "live",
    );
  });

  it("holds Flagstaff once an unmapped line is selected", () => {
    const withAction = flagstaff("black", {
      actionBrand: "arc",
      actionModel: "cdg",
      actionLength: "Short",
      actionHand: "Right",
      actionBoltFace: ".473 308",
    });
    assert.equal(
      priceForBuild(withAction, [row("FS1-UMC-BLK", 5148.67)]).state,
      "hold",
    );
    assert.equal(
      priceForBuild(flagstaff("black", { accessories: ["falcon-s40"] }), [
        row("FS1-UMC-BLK", 5148.67),
        row("X40iA", 74293.81),
      ]).state,
      "hold",
    );
    assert.equal(
      codesForBuild(flagstaff("black", { accessories: ["falcon-s40"] })),
      null,
    );
    assert.equal(
      priceForBuild(
        { ...emptyBuild(), stockFamily: "hardy", stockModel: "hybrid" },
        [row("HARDY-SS-CARBON-BLANK", 29067.69)],
      ).state,
      "hold",
    );
  });

  it("maps Xylo only when hand and action length are both known", () => {
    const xylo = { ...emptyBuild(), stockFamily: "xylo" };
    assert.equal(codesForBuild(xylo), null);
    assert.equal(
      priceForBuild(xylo, [row("M12-R700SR", 47153.23)]).state,
      "hold",
    );
    assert.deepEqual(
      codesForBuild({ ...xylo, actionLength: "Short", actionHand: "Right" }),
      ["M12-R700SR"],
    );
    assert.deepEqual(
      codesForBuild({ ...xylo, actionLength: "Short", actionHand: "Left" }),
      ["M12-R700SL"],
    );
    assert.deepEqual(
      codesForBuild({ ...xylo, actionLength: "Long", actionHand: "Right" }),
      ["M12-R700LR"],
    );
    assert.deepEqual(
      codesForBuild({ ...xylo, actionLength: "Long", actionHand: "Left" }),
      ["M12-R700LL"],
    );
    assert.equal(
      codesForBuild({ ...xylo, actionLength: "Short", actionHand: "right" }),
      null,
    );
    const priced = priceForBuild(
      { ...xylo, actionLength: "Short", actionHand: "Right" },
      [row("M12-R700SR", 47153.23)],
    );
    assert.equal(priced.state, "live");
    if (priced.state === "live")
      assert.equal(Math.round(priced.totalZar * 100), 4715323);
    const withAction = {
      ...xylo,
      actionBrand: "arc",
      actionModel: "cdg",
      actionLength: "Short",
      actionHand: "Right",
      actionBoltFace: ".473 308",
    };
    assert.equal(
      priceForBuild(withAction, [row("M12-R700SR", 47153.23)]).state,
      "hold",
    );
  });

  it("drops a blocked product name even when the code is on the matrix", () => {
    const blocked = priceForBuild(flagstaff("black"), [
      { ...row("FS1-UMC-BLK", 5148.67), name: "Mission First Tactical stock" },
    ]);
    assert.equal(blocked.state, "hold");
    assert.equal(
      priceForBuild(flagstaff("black", { accessoryOther: "MFT Battlelink" }), [
        row("FS1-UMC-BLK", 5148.67),
      ]).state,
      "hold",
    );
    assert.equal(specLabel("accessories"), "Glass");
    assert.equal(specLabel("stock"), "Stock");
  });

  it("formats rand without a public formula", () => {
    const figure = formatZar(18990.13);
    assert.match(figure, /18[\s\u00a0\u202f]?990/);
    assert.equal(
      publicUsaTextHasFormula(`${figure}\n${CPQ_PRICE_HOLD}\nPrice · ZAR`),
      false,
    );
    assert.doesNotMatch(figure, /duty|vat|margin/i);
  });

  it("keeps shopper configurator copy free of placeholder chrome, formula, and MFT", () => {
    const files = [
      "../components/cpq-shell.tsx",
      "../components/rifle-configurator.tsx",
      "../components/rifle-builder-steps.tsx",
      "../routes/sale.tsx",
      "../styles/cpq-shell.css",
    ];
    for (const rel of files) {
      const source = readSrc(rel);
      if (!rel.endsWith(".css"))
        assert.equal(publicUsaTextHasFormula(source), false, rel);
      assert.doesNotMatch(source, /\[PLACEHOLDER/i, rel);
      assert.doesNotMatch(source, /Photography and descriptions follow/i, rel);
      assert.doesNotMatch(source, /Quoted later/i, rel);
      assert.doesNotMatch(source, /mission\s*first|missionfirst|\bmft\b/i, rel);
      assert.doesNotMatch(
        source,
        /odoo\.com|workers\.dev|standard_price/i,
        rel,
      );
    }
    const shell = readSrc("../components/cpq-shell.tsx");
    assert.match(shell, /Price when live/);
    assert.match(shell, /Request quote/);
    assert.match(shell, /cpq-photo-well/);
    assert.match(shell, /disabled/);
    const rifle = readSrc("../components/rifle-configurator.tsx");
    assert.match(rifle, /CpqPriceCard/);
    assert.match(rifle, /priceForBuild/);
    assert.match(rifle, /\/api\/usa\/prices/);
    assert.match(rifle, /\/api\/quote/);
    assert.match(rifle, /specLabel/);
    assert.match(
      readSrc("../components/usa-live-prices.tsx"),
      /USA_EMPTY_SHELLS = \[0, 1, 2, 3\]/,
    );
    assert.match(
      readSrc("./coming-soon-gate.ts"),
      /export const COMING_SOON_ONLY = true/,
    );
  });
});

describe("CpqShell live builder", () => {
  it("leaves Coming Soon on and does not touch the empty /usa shells", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
    assert.doesNotMatch(readSrc("../components/cpq-shell.tsx"), /\[PLACEHOLDER/);
    assert.doesNotMatch(readSrc("../routes/sale.tsx"), /\[PLACEHOLDER/);
    assert.match(readSrc("../routes/sale.tsx"), /Configure the rifle/);
    assert.match(
      readSrc("../components/usa-live-prices.tsx"),
      /USA_EMPTY_SHELLS = \[0, 1, 2, 3\]/,
    );
    assert.doesNotMatch(readSrc("../components/usa-live-prices.tsx"), /priceForBuild|STOCK_FAMILIES|Request quote/);
  });

  it("shares the customise builder instead of forking a catalogue", () => {
    const shell = readSrc("../components/cpq-shell.tsx");
    const steps = readSrc("../components/rifle-builder-steps.tsx");
    const rifle = readSrc("../components/rifle-configurator.tsx");
    assert.match(shell, /from "@\/components\/rifle-builder-steps"/);
    assert.match(shell, /from "@\/lib\/rifle-builder"/);
    assert.match(rifle, /BuilderStepFields/);
    assert.match(steps, /STOCK_FAMILIES/);
    assert.match(steps, /ACTION_BRANDS/);
    assert.match(steps, /BARREL_BRANDS/);
    assert.match(steps, /TRIGGER_LEVERS/);
    assert.match(steps, /ACCESSORIES/);
    assert.doesNotMatch(shell, /STOCK_FAMILIES/);
    assert.doesNotMatch(shell, /ACTION_BRANDS/);
    assert.doesNotMatch(shell, /export const (STOCK_FAMILIES|ACTION_BRANDS|BARREL_BRANDS)/);
    assert.doesNotMatch(rifle, /STOCK_FAMILIES\s*=/);
  });

  it("prices Flagstaff black from company 2 and posts quote lines", () => {
    const shell = readSrc("../components/cpq-shell.tsx");
    assert.match(shell, /fetch\("\/api\/usa\/prices"/);
    assert.match(shell, /companyId: 2/);
    assert.match(shell, /priceForBuild/);
    assert.match(shell, /fetch\("\/api\/quote"/);
    assert.match(shell, /rifleQuoteRequestBody/);
    assert.match(shell, /specFamily: specFamilyFromBuild\(build\)/);
    assert.match(shell, /stockLabel\(build\)/);
    assert.match(shell, /actionLabel\(build\)/);
    assert.match(shell, /barrelLabel\(build\)/);
    assert.match(shell, /triggerLabel\(build\)/);
    assert.match(shell, /accessoryLabels\(build\)/);
    assert.match(shell, /buildHero/);
    assert.match(shell, /signedInConfiguratorClient/);
    assert.match(shell, /disabled=\{!canRequest\}/);

    const build = flagstaff("black");
    const lines = buildLines(build);
    const body = rifleQuoteRequestBody({
      build,
      lines,
      specFamily: specFamilyFromBuild(build),
      fullName: "Ada Client",
      email: "ada@example.com",
      phone: "0820000000",
      city: "Cape Town",
      message: "",
      website: "",
      startedAt: 1,
    });
    assert.equal(body.acceptTerms, true);
    assert.equal(body.build, build);
    assert.match(body.lines[0]?.name ?? "", /Flagstaff/);
    assert.match(body.lines[0]?.name ?? "", /Black/);
    assert.equal(body.specFamily, "centrefire");
    assert.equal(priceForBuild(build, []).state, "hold");
    const live = priceForBuild(build, [row("FS1-UMC-BLK", 5148.67)]);
    assert.equal(live.state, "live");
    if (live.state === "live") assert.equal(live.totalZar, 5148.67);
  });
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import { matrixDefaultCodes, xyloDefaultCode } from "./builder-books-matrix.ts";
import {
  CN_QUOTE_COMPANY_ID,
  codesForBuild,
  CPQ_PRICE_HOLD,
  formatZar,
  priceForBuild,
} from "./configurator-price.ts";
import { buildLines, emptyBuild, specFamilyFromBuild, specLabel, type RifleBuild } from "./rifle-builder.ts";
import { rifleQuoteRequestBody } from "./rifle-quote-body.ts";
import { quoteRequestEnabled, quoteRequestReason } from "./quote-request-gate.ts";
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
  it("leaves Coming Soon off (site live since 19 Oct 2026)", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.equal(CN_QUOTE_COMPANY_ID, 2);
    assert.equal(CPQ_PRICE_HOLD, "Price on request");
    assert.deepEqual(matrixDefaultCodes(), [
      "FS1-UMC-BLK",
      "FS1-UMC-TIM",
      "FS1-UMC-SON",
      "FS1-UMC-ALP",
      "FS1-UMC-PIN",
      "HALO1-UMC-BLK",
      "HALO1-UMC-TIM",
      "HALO1-UMC-SON",
      "HALO1-UMC-ALP",
      "CORE1-UMC-CDUN",
      "CORE1-UMC-CGAP",
      "CORE1-UMC-CHO",
      "CORE1-UMC-FRG",
      "CORE1-UMC-FKB",
      "CORE1-UMC-FGG",
      "PHX105-10",
      "PHX105-11",
      "PHX105-12",
      "PHX105-31",
      "PHX105-49",
      "PHX205-10",
      "PHX205-11",
      "PHX205-12",
      "PHX205-31",
      "PHX205-49",
      "M12-R700SR",
      "M12-R700SL",
      "M12-R700LR",
      "M12-R700LL",
      "S40iB",
      "T50iB",
      "S1003",
    ]);
    assert.equal(new Set(matrixDefaultCodes()).size, matrixDefaultCodes().length);
    assert.equal(matrixDefaultCodes().length, 32);
    assert.equal(matrixDefaultCodes().includes("X40iA"), false);
    assert.equal(matrixDefaultCodes().includes("HARDY-SS-CARBON-BLANK"), false);
    assert.equal(matrixDefaultCodes().includes("115750-BLK"), false);
    assert.equal(
      matrixDefaultCodes().includes("CN-HST-HSTA30SRECEIVERSUITABLEFORALLBOLTFACESIZ"),
      false,
    );
    assert.equal(
      matrixDefaultCodes().includes("CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223"),
      false,
    );
    for (const held of [
      "HARDY-STOCK-REM-HUNTER",
      "HARDY-SUP-COMPACT",
      "HARDY-SUP-COVERT",
      "HARDY-SS-BLANK",
      "HARDY-SS-FLUTED-BLANK",
      "HALO1-UMC-PIN",
      "S30iB",
      "X60iA",
      "15TSR2-378FL-FHBK",
    ]) {
      assert.equal(matrixDefaultCodes().includes(held), false, held);
    }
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
      priceForBuild(flagstaff("black", { accessories: ["hardy-can"] }), [
        row("FS1-UMC-BLK", 5148.67),
        row("X40iA", 74293.81),
      ]).state,
      "hold",
    );
    assert.equal(
      codesForBuild(flagstaff("black", { accessories: ["hardy-can"] })),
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
    // The builder now files Xylo as stockFamily "arc" / stockModel "xylo"; a bare
    // stockFamily "xylo" build has no stock line any more, so codesForBuild's xylo
    // branch is unreachable (reported; priceForBuild is not wired into any page).
    // The Books matrix rule itself still holds: no code until hand AND length are known.
    assert.equal(codesForBuild({ ...emptyBuild(), stockFamily: "xylo" }), null);
    assert.equal(xyloDefaultCode("", ""), null);
    assert.equal(xyloDefaultCode("Short", ""), null);
    assert.equal(xyloDefaultCode("", "Right"), null);
    assert.equal(xyloDefaultCode("Short", "Right"), "M12-R700SR");
    assert.equal(xyloDefaultCode("Short", "Left"), "M12-R700SL");
    assert.equal(xyloDefaultCode("Long", "Right"), "M12-R700LR");
    assert.equal(xyloDefaultCode("Long", "Left"), "M12-R700LL");
    assert.equal(xyloDefaultCode("Short", "right"), null);
    for (const code of ["M12-R700SR", "M12-R700SL", "M12-R700LR", "M12-R700LL"])
      assert.ok(matrixDefaultCodes().includes(code), code);
  });

  it("prices Halo, Core, Phoenix with length, and Falcon glass from company 2", () => {
    const halo = {
      black: "HALO1-UMC-BLK",
      timber: "HALO1-UMC-TIM",
      sonoran: "HALO1-UMC-SON",
      alpine: "HALO1-UMC-ALP",
    };
    for (const [colour, code] of Object.entries(halo)) {
      assert.deepEqual(
        codesForBuild({
          ...emptyBuild(),
          stockFamily: "grayboe",
          stockModel: "halo",
          stockColour: colour,
        }),
        [code],
      );
    }
    assert.equal(
      codesForBuild({
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "halo",
        stockColour: "pine",
      }),
      null,
    );
    const haloLive = priceForBuild(
      {
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "halo",
        stockColour: "black",
      },
      [row("HALO1-UMC-BLK", 7036.54)],
    );
    assert.equal(haloLive.state, "live");
    if (haloLive.state === "live")
      assert.equal(Math.round(haloLive.totalZar * 100), 703654);
    assert.equal(
      priceForBuild(
        {
          ...emptyBuild(),
          stockFamily: "grayboe",
          stockModel: "halo",
          stockColour: "black",
        },
        [{ ...row("HALO1-UMC-BLK", 7036.54), companyId: 1 }],
      ).state,
      "hold",
    );

    const core = {
      dune: "CORE1-UMC-CDUN",
      gap: "CORE1-UMC-CGAP",
      orange: "CORE1-UMC-CHO",
      ranger: "CORE1-UMC-FRG",
      kodiak: "CORE1-UMC-FKB",
      gunner: "CORE1-UMC-FGG",
    };
    for (const [colour, code] of Object.entries(core)) {
      assert.deepEqual(
        codesForBuild({
          ...emptyBuild(),
          stockFamily: "grayboe",
          stockModel: "core",
          stockColour: colour,
        }),
        [code],
      );
    }
    const coreLive = priceForBuild(
      {
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "core",
        stockColour: "dune",
      },
      [row("CORE1-UMC-CDUN", 29690.67)],
    );
    assert.equal(coreLive.state, "live");
    if (coreLive.state === "live")
      assert.equal(Math.round(coreLive.totalZar * 100), 2969067);

    const phoenixColours = [
      ["black-web", "10"],
      ["olive-web", "11"],
      ["tan-web", "12"],
      ["woodland", "31"],
      ["orange", "49"],
    ] as const;
    for (const [colour, suffix] of phoenixColours) {
      assert.deepEqual(
        codesForBuild({
          ...emptyBuild(),
          stockFamily: "grayboe",
          stockModel: "phoenix-2",
          stockColour: colour,
          actionLength: "Short",
        }),
        [`PHX105-${suffix}`],
      );
      assert.deepEqual(
        codesForBuild({
          ...emptyBuild(),
          stockFamily: "grayboe",
          stockModel: "phoenix-2",
          stockColour: colour,
          actionLength: "Long",
        }),
        [`PHX205-${suffix}`],
      );
    }
    const phoenixShort = {
      ...emptyBuild(),
      stockFamily: "grayboe",
      stockModel: "phoenix-2",
      stockColour: "black-web",
      actionLength: "Short",
    };
    assert.deepEqual(codesForBuild(phoenixShort), ["PHX105-10"]);
    assert.equal(
      codesForBuild({ ...phoenixShort, actionLength: "" }),
      null,
    );
    assert.equal(
      codesForBuild({ ...phoenixShort, actionLength: "short" }),
      null,
    );
    assert.equal(
      codesForBuild({ ...phoenixShort, stockColour: "black" }),
      null,
    );
    assert.equal(priceForBuild(phoenixShort, []).state, "hold");
    assert.equal(
      priceForBuild(phoenixShort, [row("PHX205-10", 100)]).state,
      "hold",
    );
    const phoenixLive = priceForBuild(phoenixShort, [row("PHX105-10", 100)]);
    assert.equal(phoenixLive.state, "live");
    if (phoenixLive.state === "live") assert.equal(phoenixLive.totalZar, 100);
    assert.equal(
      codesForBuild({
        ...phoenixShort,
        actionBrand: "arc",
        actionModel: "cdg",
        actionHand: "Right",
        actionBoltFace: ".473 308",
      }),
      null,
    );

    const withGlass = flagstaff("black", {
      accessories: ["falcon-s40", "falcon-t50", "falcon-endura"],
    });
    assert.deepEqual(codesForBuild(withGlass), [
      "FS1-UMC-BLK",
      "S40iB",
      "T50iB",
      "S1003",
    ]);
    assert.deepEqual(
      buildLines(withGlass)
        .filter((line) => line.stepKey === "accessories")
        .map((line) => line.id),
      ["falcon-s40", "falcon-t50", "falcon-endura"],
    );
    const pair = flagstaff("black", { accessories: ["falcon-s40"] });
    assert.deepEqual(codesForBuild(pair), ["FS1-UMC-BLK", "S40iB"]);
    assert.equal(
      priceForBuild(pair, [
        row("FS1-UMC-BLK", 5148.67),
        row("X40iA", 74293.81),
      ]).state,
      "hold",
    );
    const summed = priceForBuild(pair, [
      row("FS1-UMC-BLK", 5148.67),
      row("S40iB", 21176.21),
    ]);
    assert.equal(summed.state, "live");
    if (summed.state === "live")
      assert.equal(Math.round(summed.totalZar * 100), 2632488);
    const three = priceForBuild(withGlass, [
      row("FS1-UMC-BLK", 5148.67),
      row("S40iB", 21176.21),
      row("T50iB", 20184.67),
      row("S1003", 13385.64),
    ]);
    assert.equal(three.state, "live");
    if (three.state === "live")
      assert.equal(Math.round(three.totalZar * 100), 5989519);
    assert.equal(
      priceForBuild(withGlass, [
        row("FS1-UMC-BLK", 5148.67),
        row("S40iB", 21176.21),
        row("T50iB", 20184.67),
      ]).state,
      "hold",
    );
    assert.deepEqual(
      codesForBuild({
        ...phoenixShort,
        accessories: ["falcon-s40"],
      }),
      ["PHX105-10", "S40iB"],
    );
  });

  it("holds Hardy, hardy-can, ARC, IBI, HST, Eagle, and unmapped glass", () => {
    assert.equal(
      priceForBuild(
        { ...emptyBuild(), stockFamily: "hardy", stockModel: "hybrid" },
        [row("HARDY-SS-CARBON-BLANK", 29067.69)],
      ).state,
      "hold",
    );
    assert.equal(
      priceForBuild(
        { ...emptyBuild(), stockFamily: "hardy", stockModel: "project-x" },
        [row("FS1-UMC-BLK", 5148.67)],
      ).state,
      "hold",
    );
    assert.equal(
      codesForBuild(flagstaff("black", { accessories: ["hardy-can"] })),
      null,
    );
    assert.equal(
      codesForBuild(
        flagstaff("black", { accessories: ["falcon-s40", "hardy-can"] }),
      ),
      null,
    );
    assert.equal(
      codesForBuild(flagstaff("black", { accessories: ["X40iA"] })),
      null,
    );
    assert.equal(
      codesForBuild(flagstaff("black", { accessoryOther: "Falcon S40i+" })),
      null,
    );
    assert.equal(
      codesForBuild({
        ...emptyBuild(),
        stockFamily: "grayboe",
        stockModel: "eagle",
        stockColour: "black",
      }),
      null,
    );
    for (const action of [
      { actionBrand: "arc", actionModel: "cdg" },
      { actionBrand: "ibi-hmb", actionModel: "hmb-tactical" },
      { actionBrand: "hst", actionModel: "a30" },
    ]) {
      assert.equal(
        codesForBuild(
          flagstaff("black", {
            ...action,
            actionLength: "Short",
            actionHand: "Right",
            actionBoltFace: ".473 308",
          }),
        ),
        null,
        action.actionBrand,
      );
    }
    assert.equal(
      codesForBuild(
        flagstaff("black", { triggerKind: "diamond", triggerLever: "flat" }),
      ),
      null,
    );
    assert.equal(
      codesForBuild(
        flagstaff("black", {
          barrelBrand: "ibi",
          barrelFamily: "stainless",
          barrelContour: 'M24/M40 .90@26"',
          barrelLength: '24"',
          barrelCalibre: "308 Winchester",
          barrelThread: "5/8-24",
        }),
      ),
      null,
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
      "./quote-request-gate.ts",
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
    assert.match(shell, /no price is ever shown to the client/);
    assert.match(shell, /Request quote/);
    assert.match(shell, /cpq-photo-well/);
    assert.match(shell, /disabled/);
    const rifle = readSrc("../components/rifle-configurator.tsx");
    assert.match(rifle, /CpqPriceCard/);
    assert.doesNotMatch(rifle, /priceForBuild|configurator-price/);
    assert.doesNotMatch(rifle, /\/api\/usa\/prices/);
    assert.match(rifle, /\/api\/quote/);
    assert.match(rifle, /specLabel/);
    assert.match(
      readSrc("./coming-soon-gate.ts"),
      /export const COMING_SOON_ONLY = false/,
    );
  });
});

describe("CpqShell live builder", () => {
  it("leaves Coming Soon off (site live since 19 Oct 2026)", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
    assert.doesNotMatch(readSrc("../components/cpq-shell.tsx"), /\[PLACEHOLDER/);
    assert.doesNotMatch(readSrc("../routes/sale.tsx"), /\[PLACEHOLDER/);
    assert.match(readSrc("../routes/sale.tsx"), /Configure the rifle/);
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
    assert.match(steps, /TRIGGER_BRANDS/);
    assert.match(steps, /EXTRAS/);
    assert.doesNotMatch(shell, /STOCK_FAMILIES/);
    assert.doesNotMatch(shell, /ACTION_BRANDS/);
    assert.doesNotMatch(shell, /export const (STOCK_FAMILIES|ACTION_BRANDS|BARREL_BRANDS)/);
    assert.doesNotMatch(rifle, /STOCK_FAMILIES\s*=/);
  });

  it("prices Flagstaff black from company 2 and posts quote lines", () => {
    const shell = readSrc("../components/cpq-shell.tsx");
    assert.doesNotMatch(shell, /fetch\("\/api\/usa\/prices"/);
    assert.doesNotMatch(shell, /priceForBuild|configurator-price|listPriceZar/);
    assert.match(shell, /fetch\("\/api\/quote"/);
    assert.match(shell, /rifleQuoteRequestBody/);
    assert.match(shell, /specFamily: specFamilyFromBuild\(build\)/);
    assert.match(shell, /stockLabel\(build\)/);
    assert.match(shell, /actionLabel\(build\)/);
    assert.match(shell, /barrelLabel\(build\)/);
    assert.match(shell, /triggerLabel\(build\)/);
    assert.match(shell, /accessoryLabels\(build\)/);
    assert.match(shell, /ConfiguratorVisual/);
    // /customise draws its own review stack from buildVisualStack instead of mounting ConfiguratorVisual.
    assert.match(readSrc("../components/rifle-configurator.tsx"), /buildVisualStack/);
    assert.match(readSrc("../components/configurator-visual.tsx"), /buildVisualStack/);
    assert.match(shell, /signedInConfiguratorClient/);
    assert.match(shell, /quoteRequestReason/);
    assert.match(shell, /stockReady\(build\)/);
    assert.doesNotMatch(shell, /actionReady\(build\) && barrelReady\(build\)/);
    assert.match(shell, /disabled=\{!canRequest\}/);
    assert.match(shell, /cpq-quote-reason/);
    assert.match(readSrc("../components/rifle-configurator.tsx"), /quoteRequestReason/);
    assert.match(
      readSrc("../components/rifle-configurator.tsx"),
      /id === "stock" \|\| id === "action" \|\| id === "barrel" \|\| id === "trigger" \|\| id === "accessories"/,
    );
    assert.match(
      readSrc("../routes/operations.tsx"),
      /a staff sign-in cannot send a quote request/,
    );
    assert.equal(publicUsaTextHasFormula(readSrc("./quote-request-gate.ts")), false);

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
      acceptTerms: true,
    });
    assert.equal(body.acceptTerms, true);
    assert.equal(
      rifleQuoteRequestBody({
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
        acceptTerms: false,
      }).acceptTerms,
      false,
    );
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

describe("quote request gate", () => {
  const open = { signedIn: true, termsAccepted: true, stockReady: true };

  it("enables only for a signed-in client with terms and a stock", () => {
    assert.equal(quoteRequestReason(open), "");
    assert.equal(quoteRequestEnabled(open), true);
    assert.equal(
      quoteRequestReason({ ...open, signedIn: false }),
      "Register and sign in to submit a quote.",
    );
    assert.equal(
      quoteRequestReason({ ...open, stockReady: false }),
      "Complete the stock step to request a quote.",
    );
    assert.equal(
      quoteRequestReason({ ...open, termsAccepted: false }),
      "Accept the terms to request a quote.",
    );
    assert.equal(
      quoteRequestReason({ signedIn: true, termsAccepted: false, stockReady: false }),
      "Complete the stock step to request a quote.",
    );
    assert.equal(
      quoteRequestReason({ ...open, actionReady: false }),
      "Complete the action step to request a quote.",
    );
    assert.equal(
      quoteRequestReason({ ...open, barrelReady: false }),
      "Complete the barrel step to request a quote.",
    );
    assert.equal(
      quoteRequestReason({ ...open, triggerReady: false }),
      "Complete the trigger step to request a quote.",
    );
    assert.equal(quoteRequestEnabled({ ...open, signedIn: false }), false);
    assert.equal(
      publicUsaTextHasFormula(
        [
          quoteRequestReason(open),
          quoteRequestReason({ ...open, signedIn: false }),
          quoteRequestReason({ ...open, stockReady: false }),
          quoteRequestReason({ ...open, termsAccepted: false }),
        ].join("\n"),
      ),
      false,
    );
  });

  it("does not treat a staff session as client sign-in", () => {
    const gate = readSrc("./quote-request-gate.ts");
    const session = readSrc("../components/configurator-session.tsx");
    assert.match(gate, /verified client is signed in/i);
    assert.doesNotMatch(gate, /cn_staff|staffPreview|staffCookie/i);
    assert.match(session, /phone_verified/);
    assert.match(session, /id !== "guest"/);
    assert.doesNotMatch(session, /cn_staff_session/);
    assert.match(readSrc("../../server/quote-api.ts"), /CLIENT_SIGNIN_REQUIRED/);
    // The server gate is now a verified WhatsApp number on the signed-in client (#151).
    assert.match(readSrc("../../server/quote-api.ts"), /if \(!canRequestQuotes\(portal\)\)/);
    assert.match(readSrc("../../server/quote-api.ts"), /WHATSAPP_REQUIRED/);
  });
});

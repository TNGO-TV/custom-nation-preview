import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  ACTION_BOLT_FACE,
  ACTION_BRANDS,
  ACTION_HAND,
  ACTION_LENGTH,
  ACTION_MODELS,
  BARREL_BRANDS,
  GRAYBOE_MODELS,
  IBI_CALIBRES,
  IBI_CARBON_CONTOURS,
  IBI_CARBON_FLUTING,
  IBI_CARBON_LENGTHS,
  IBI_CENTREFIRE_CALIBRES,
  IBI_CONTOURS,
  IBI_FAMILIES,
  IBI_FLUTING,
  IBI_LENGTHS,
  IBI_STAINLESS_CONTOURS,
  KROSEG_MODELS,
  LW_CALIBRES,
  LW_CONTOURS,
  LW_FAMILY,
  LW_LENGTHS,
  LW_THREADS,
  MDT_MODELS,
  STOCK_FAMILIES,
  TRIGGER_STAGES,
  actionReady,
  barrelReady,
  buildVisualStack,
  builderGuide,
  emptyBuild,
  stockLabel,
  stockReady,
  triggerLabel,
  triggerReady,
  BUILDER_STEPS,
  HARDY_BARREL_CALIBRES,
  accessoryLabels,
  boltFaceFamily,
  calibresForAction,
  withCalibreGuard,
} from "./rifle-builder.ts";
import { IBI_CENTREFIRE_SPEC } from "./ibi-quote.ts";

describe("configurator calibres follow the action", () => {
  it("reads bolt-face families", () => {
    assert.equal(boltFaceFamily(".380 223"), "223");
    assert.equal(boltFaceFamily(".384 223 family"), "223");
    assert.equal(boltFaceFamily(".441 6 ARC"), "6arc");
    assert.equal(boltFaceFamily(".480 308"), "308");
    assert.equal(boltFaceFamily(".470 6.5 CM / 308"), "308");
    assert.equal(boltFaceFamily(".535 Magnum"), "magnum");
    assert.equal(boltFaceFamily(".540 6.5 PRC"), "magnum");
    assert.equal(boltFaceFamily(".588 338 Lapua"), "lapua");
    assert.equal(boltFaceFamily(".422"), null);
    assert.equal(boltFaceFamily(""), null);
  });

  it("IBI HMB short action with a .480 bolt face offers 308-family calibres only", () => {
    const list = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".480 308", actionLength: "Short" });
    assert.equal(list.includes("22 LR"), false);
    assert.equal(list.includes("338 Lapua"), false);
    assert.equal(list.includes("300 PRC"), false);
    assert.equal(list.includes("223 Wylde"), false);
    assert.equal(list.includes("30-06"), false);
    for (const calibre of ["22 Creedmoor", "6mm Creedmoor", "6 GT", "6.5 Creedmoor", "7mm-08", "308 Winchester"]) {
      assert.equal(list.includes(calibre), true, calibre);
    }
    const long = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".480 308", actionLength: "Long" });
    assert.equal(long.includes("30-06"), true);
  });

  it("magnum and 223 faces, unknown faces, and no action yet", () => {
    const magnum = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".535 Magnum", actionLength: "Long" });
    assert.deepEqual(magnum, ["6.5 PRC", "7 PRC", "300 Win Mag", "300 PRC"]);
    const small = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".378 223", actionLength: "Short" });
    assert.deepEqual(small, ["223 Wylde"]);
    const lapua = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".588 338 Lapua", actionLength: "Long" });
    assert.deepEqual(lapua, ["338 Lapua"]);
    const unknownFace = calibresForAction(IBI_CALIBRES, { actionBoltFace: ".422", actionLength: "Long" });
    assert.deepEqual(unknownFace, IBI_CENTREFIRE_CALIBRES);
    assert.deepEqual(calibresForAction(IBI_CALIBRES, { actionBoltFace: "", actionLength: "" }), IBI_CALIBRES);
    const unknownCalibre = calibresForAction(["Mystery 7mm"], { actionBoltFace: ".480 308", actionLength: "Short" });
    assert.deepEqual(unknownCalibre, ["Mystery 7mm"]);
    assert.equal(calibresForAction(HARDY_BARREL_CALIBRES, { actionBoltFace: ".473 308", actionLength: "Short" }).includes("300 Win Mag"), false);
  });

  it("clears a calibre that no longer suits a new bolt face", () => {
    const built = {
      ...emptyBuild(),
      actionBrand: "ibi",
      actionModel: "hmb-tactical",
      actionLength: "Long",
      actionHand: "Right",
      actionBoltFace: ".535 Magnum",
      barrelBrand: "ibi",
      barrelFamily: "stainless",
      barrelContour: 'MTU .93@26"',
      barrelLength: '26"',
      barrelCalibre: "300 PRC",
      barrelThread: "5/8-24",
    };
    assert.equal(barrelReady(built), true);
    assert.deepEqual(withCalibreGuard(built, { actionBoltFace: ".480 308" }), {
      actionBoltFace: ".480 308",
      barrelCalibre: "",
      barrelThread: "",
    });
    assert.deepEqual(withCalibreGuard(built, { actionHand: "Left" }), { actionHand: "Left" });
    assert.equal(barrelReady({ ...built, actionBoltFace: ".480 308" }), false);
  });
});

describe("configurator steps match the homepage band", () => {
  it("has an optional glass step before Review, and HST Mechanik and Proof Research", () => {
    assert.deepEqual(
      BUILDER_STEPS.map((item) => item.id),
      ["stock", "action", "barrel", "trigger", "accessories", "review", "submit"],
    );
    assert.equal(ACTION_BRANDS.find((item) => item.id === "hst")?.name, "HST Mechanik");
    assert.match(ACTION_BRANDS.find((item) => item.id === "hst")?.image ?? "", /ac-03-hst-tecnik-germany\.png$/);
    const proof = BARREL_BRANDS.find((item) => item.id === "proof");
    assert.equal(proof?.name, "Proof Research");
    assert.match(proof?.image ?? "", /br-03-proof-research\.jpg$/);
    const withGlass = buildVisualStack({ ...emptyBuild(), accessories: ["falcon-s40"] });
    assert.equal(withGlass.at(-1)?.id, "glass");
    assert.deepEqual(accessoryLabels({ ...emptyBuild(), accessories: ["falcon-s40"] }), ["Falcon S40i+"]);
    const proofReady = barrelReady({
      ...emptyBuild(),
      barrelBrand: "proof",
      barrelFamily: "Carbon Fiber",
      barrelContour: "Confirm with our team",
      barrelLength: '24"',
      barrelCalibre: "6.5 Creedmoor",
      barrelThread: "5/8-24",
    });
    assert.equal(proofReady, true);
    const band = readFileSync(new URL("../components/home-story-bands.tsx", import.meta.url), "utf8");
    // Band copy follows the Figma frame (8ec6672, 15 Oct); the glass step itself stays optional (Next is always offered).
    assert.match(band, /Watch the build come together/);
    assert.match(band, /label: "Glass"/);
  });
});

function onDisk(src: string) {
  assert.equal(src.startsWith("/images/"), true, src);
  assert.equal(existsSync(new URL(`../../public${src}`, import.meta.url)), true, src);
}

describe("configurator stock and barrel photos", () => {
  it("keeps Coming Soon off (site live since 19 Oct 2026)", () => {
    assert.equal(COMING_SOON_ONLY, false);
  });

  it("opens models under Kroseg, ARC, and MDT", () => {
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "grayboe" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "grayboe", stockModel: "flagstaff" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "grayboe", stockModel: "flagstaff", stockColour: "black" }), true);

    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "kroseg" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "kroseg", stockModel: "hunter" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "kroseg", stockModel: "hunter", stockColour: "carbon-black" }), true);
    assert.deepEqual(
      KROSEG_MODELS.map((model) => model.code),
      ["HY-01", "HY-02", "HY-03"],
    );
    assert.deepEqual(KROSEG_MODELS[0]?.colours?.map((colour) => colour.name), ["Carbon Black", "Hybrid", "Tundra", "Forest"]);

    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "arc" }), true);
    assert.equal(stockLabel({ ...emptyBuild(), stockFamily: "arc" }), "ARC");
    assert.match(STOCK_FAMILIES.find((item) => item.id === "arc")?.image ?? "", /st-03-american-rifle-company\.png$/);
    assert.equal(ACTION_MODELS.arc[0]?.name, "Coup de Grâce");
    assert.match(ACTION_MODELS.arc[0]?.image ?? "", /am-01-american-rifle-company-coup-de-grace\.png$/);

    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt", stockModel: "elite" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt", stockModel: "elite", stockColour: "titanium-blue" }), true);
    assert.deepEqual(
      MDT_MODELS.map((model) => model.name),
      ["Elite", "Premier Gen 2", "HNT26", "TMBR Core", "DRT"],
    );
    const hnt = MDT_MODELS.find((model) => model.id === "hnt26");
    assert.deepEqual(hnt?.colours?.map((colour) => colour.name), ["Black Carbon Fibre", "Cobalt Green"]);
    assert.equal(hnt?.colours?.some((colour) => /fde/i.test(colour.name)), false);
    for (const family of STOCK_FAMILIES) onDisk(family.image);
    for (const model of [...GRAYBOE_MODELS, ...KROSEG_MODELS, ...MDT_MODELS]) {
      onDisk(model.image);
      for (const colour of model.colours ?? []) {
        if (colour.image) onDisk(colour.image);
        assert.equal(/grayboe-phoenix-2-(?:black-gray-webbing|gray-black-webbing|woodland-camo)\.webp$/.test(colour.image ?? ""), false);
      }
    }
  });

  it("keeps IBI barrel tiles on BR-01 and action tiles on the action photos", () => {
    const barrel = BARREL_BRANDS.find((item) => item.id === "ibi");
    const actionBrand = ACTION_BRANDS.find((item) => item.id === "ibi");
    const actionModel = ACTION_MODELS.ibi[0];
    assert.match(barrel?.image ?? "", /br-01-ibi-precision-systems\.png$/);
    assert.match(actionBrand?.image ?? "", /ac-02-ibi-bolt-actions\.png$/);
    assert.match(actionModel?.image ?? "", /am-02-ibi-hmb-tactical\.png$/);
    assert.deepEqual(
      IBI_FAMILIES.map((family) => family.name),
      ["Stainless Steel", "Carbon Fibre"],
    );
    assert.equal(IBI_FAMILIES.some((family) => family.id === "rimfire"), false);
    const stack = buildVisualStack({
      ...emptyBuild(),
      barrelBrand: "ibi",
      barrelFamily: "carbon",
      actionBrand: "ibi",
      actionModel: "hmb-tactical",
    });
    assert.match(stack.find((frame) => frame.id === "barrel")?.src ?? "", /br-01-ibi-precision-systems\.png$/);
    assert.match(stack.find((frame) => frame.id === "action")?.src ?? "", /am-02-ibi-hmb-tactical\.png$/);
    const empty = buildVisualStack(emptyBuild());
    assert.deepEqual(empty.map((frame) => frame.id), ["stock", "action", "barrel", "trigger"]);
    for (const frame of empty) {
      assert.equal(frame.src, "");
      assert.equal(frame.chosen, false);
    }
    for (const frame of stack) {
      assert.equal(/\b(BR|AC|AM|ST|GB|HY|MD)-\d+/.test(frame.caption), false, frame.caption);
    }
  });

  it("fills Lothar Walther, Lone Peak, Terminus, and the IBI launch lists", () => {
    assert.equal(LW_FAMILY, "Stainless Steel");
    assert.deepEqual(LW_CONTOURS, IBI_STAINLESS_CONTOURS);
    assert.equal(LW_CONTOURS.some((item) => /carbon/i.test(item)), false);
    assert.deepEqual(LW_LENGTHS, ['20"', '22"', '24"', '26"', '28"', '32"']);
    assert.deepEqual(IBI_LENGTHS, IBI_CENTREFIRE_SPEC.lengths);
    assert.equal(LW_CALIBRES.includes("22 LR"), false);
    assert.deepEqual(LW_CALIBRES, IBI_CENTREFIRE_CALIBRES);
    assert.deepEqual(LW_THREADS, ["5/8-24", "1/2-28", "11° target crown (no thread)"]);
    assert.equal(IBI_CALIBRES[0], "22 LR");
    assert.deepEqual(IBI_CARBON_CONTOURS, ['Carbon Alpine .80@22"', 'Carbon Hunter .89@26"']);
    assert.equal(IBI_STAINLESS_CONTOURS.some((item) => /carbon/i.test(item)), false);
    assert.deepEqual(IBI_CARBON_LENGTHS, ['20"', '22"', '24"', '26"']);
    assert.equal(IBI_CENTREFIRE_CALIBRES.includes("22 LR"), false);
    assert.deepEqual(IBI_CARBON_FLUTING, ["None"]);
    assert.deepEqual(IBI_FLUTING, ["None", "Spiral", "Straight"]);
    assert.equal(IBI_CONTOURS.includes('Carbon Alpine .80@22"'), true);
    assert.equal(IBI_CONTOURS.includes('Mountain Lite .60@24"'), true);

    assert.deepEqual(ACTION_LENGTH.terminus, ["Short", "Long"]);
    assert.deepEqual(ACTION_LENGTH["lone-peak"], ["Short", "Long"]);
    assert.deepEqual(ACTION_HAND, ["Right", "Left"]);
    assert.deepEqual(ACTION_BOLT_FACE.terminus, [".378 223", ".473 308", ".535 Magnum"]);
    assert.deepEqual(ACTION_BOLT_FACE["lone-peak"], [".378 223", ".473 308", ".535 Magnum"]);

    const terminus = {
      ...emptyBuild(),
      actionBrand: "terminus",
      actionModel: "zeus",
      actionLength: "Long",
      actionHand: "Left",
      actionBoltFace: ".535 Magnum",
    };
    assert.equal(actionReady(terminus), true);
    assert.equal(actionReady({ ...terminus, actionLength: "", actionBoltFace: "" }), false);
    assert.equal(
      barrelReady({
        ...emptyBuild(),
        barrelBrand: "lothar-walther",
        barrelFamily: LW_FAMILY,
        barrelContour: LW_CONTOURS[0],
        barrelLength: '20"',
        barrelCalibre: "308 Winchester",
        barrelThread: "5/8-24",
      }),
      true,
    );
  });

  it("guides each customise screen and keeps the trigger stage off the stock and the action", () => {
    assert.equal(builderGuide("stock", "brand"), "Choose a stock.");
    assert.equal(builderGuide("stock", "model"), "Choose the model.");
    assert.equal(builderGuide("stock", "colour"), "Choose the colour.");
    assert.equal(builderGuide("action", "brand"), "Choose the action.");
    assert.equal(builderGuide("action", "model"), "Choose the model.");
    assert.equal(builderGuide("action", "spec"), "Choose length, hand and bolt face.");
    assert.equal(builderGuide("barrel", "brand"), "Choose the barrel.");
    assert.equal(builderGuide("barrel", "spec"), "Choose the specification.");
    assert.equal(builderGuide("trigger", "brand"), "Choose the trigger.");
    assert.equal(builderGuide("trigger", "model"), "Choose the model.");
    assert.equal(builderGuide("trigger", "stage"), "Choose single stage or two stage.");
    assert.deepEqual(
      TRIGGER_STAGES.map((stage) => stage.name),
      ["Single stage", "Two stage"],
    );

    const picked = {
      ...emptyBuild(),
      stockFamily: "kroseg",
      stockModel: "competition",
      actionBrand: "terminus",
      actionModel: "zeus",
      triggerBrand: "bix-n-andy",
    };
    assert.equal(triggerReady(picked), false);
    assert.equal(triggerReady({ ...picked, triggerModel: "competition" }), false);
    assert.equal(triggerReady({ ...picked, triggerModel: "competition", triggerStage: "single" }), true);
    assert.equal(triggerReady({ ...picked, triggerModel: "hit", triggerStage: "two", triggerBrand: "timney" }), true);
    assert.equal(triggerLabel({ ...picked, triggerModel: "tacsport-pro", triggerStage: "two" }), "Bix'n Andy · TacSport Pro · Two stage");

    const steps = readFileSync(new URL("../components/rifle-builder-steps.tsx", import.meta.url), "utf8");
    const rifle = readFileSync(new URL("../components/rifle-configurator.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../styles/cpq-shell.css", import.meta.url), "utf8");
    const barrel = steps.slice(steps.indexOf("function barrelBeside"), steps.indexOf("function triggerBeside"));
    assert.match(steps, /builderGuide/);
    assert.match(steps, /choice-nav/);
    assert.match(steps, /choice-line/);
    assert.match(steps, /choice-next/);
    assert.match(steps, /TRIGGER_STAGES/);
    assert.match(barrel, /open\(1\)/);
    assert.match(barrel, /depth: 1/);
    assert.equal(barrel.match(/BARREL_BRANDS/g)?.length, 1);
    assert.match(css, /\.choice-line \{[^}]*justify-content:\s*flex-start/);
    assert.match(css, /\.choice-next[^}]*position:\s*static/);
    assert.doesNotMatch(css, /choice-next[\s\S]{0,80}position:\s*fixed/);
    assert.match(rifle, /setTravel/);
    assert.doesNotMatch(steps, /choice-settled/);
    // Skip exists on the accessories card only (Jonathan, 13 Oct 2026).
    const extrasCard = steps.slice(steps.indexOf("function accessoriesBeside"), steps.indexOf("function ExtrasQuestion"));
    assert.match(extrasCard, /Skip/);
    assert.doesNotMatch(steps.replace(extrasCard, ""), /\bSkip\b/);
    assert.doesNotMatch(steps, /triggerModel:\s*build\.stockModel|triggerModel:\s*build\.actionModel/);
    assert.doesNotMatch(steps, /scrollTo|scrollIntoView|scrollBy/);
    assert.doesNotMatch(rifle, /scrollTo|scrollIntoView|scrollBy|\.focus\(/);
    assert.match(rifle, /customise-still/);
    assert.match(rifle, /pointerdown/);
    assert.match(css, /html\.customise-still[\s\S]{0,160}overflow-anchor:\s*none/);
    assert.doesNotMatch(rifle, /studio-navigation|\bskip:/);
    assert.match(rifle, /configurator-review-split/);
    assert.match(rifle, /actionReady\(build\)/);
    assert.match(rifle, /barrelReady\(build\)/);
    assert.match(rifle, /triggerReady\(build\)/);
  });
});

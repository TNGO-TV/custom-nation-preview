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
} from "./rifle-builder.ts";

function onDisk(src: string) {
  assert.equal(src.startsWith("/images/"), true, src);
  assert.equal(existsSync(new URL(`../../public${src}`, import.meta.url)), true, src);
}

describe("configurator stock and barrel photos", () => {
  it("keeps Coming Soon on", () => {
    assert.equal(COMING_SOON_ONLY, true);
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
    assert.deepEqual(LW_LENGTHS, ['16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"']);
    assert.equal(LW_CALIBRES.includes("22 LR"), false);
    assert.deepEqual(LW_CALIBRES, IBI_CENTREFIRE_CALIBRES);
    assert.deepEqual(LW_THREADS, ["5/8-24", "1/2-28", "11° target crown (no thread)"]);
    assert.equal(IBI_CALIBRES[0], "22 LR");
    assert.deepEqual(IBI_CARBON_CONTOURS, ['Carbon Alpine .80@22"', 'Carbon Hunter .89@26"']);
    assert.equal(IBI_STAINLESS_CONTOURS.some((item) => /carbon/i.test(item)), false);
    assert.deepEqual(IBI_CARBON_LENGTHS, ['18"', '20"', '22"', '24"', '26"']);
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
    assert.doesNotMatch(steps, /choice-settled|Skip/);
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

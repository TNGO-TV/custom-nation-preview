import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  ACTION_BRANDS,
  ACTION_MODELS,
  ARC_STOCK_MODELS,
  BARREL_BRANDS,
  IBI_FAMILIES,
  KROSEG_MODELS,
  MDT_MODELS,
  buildVisualStack,
  emptyBuild,
  stockReady,
} from "./rifle-builder.ts";

const ACTION_STILLS = ["ibi-hmb-action", "ultimatum-hmb", "deuce-", "hmb-6", "xylo"];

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

    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "arc" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "arc", stockModel: "coup-de-grace" }), true);
    assert.equal(ARC_STOCK_MODELS[0]?.code, "AM-01");
    assert.equal(ARC_STOCK_MODELS[0]?.colours, undefined);

    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt", stockModel: "elite" }), false);
    assert.equal(stockReady({ ...emptyBuild(), stockFamily: "mdt", stockModel: "elite", stockColour: "titanium-blue" }), true);
    const hnt = MDT_MODELS.find((model) => model.id === "hnt26");
    assert.deepEqual(hnt?.colours?.map((colour) => colour.name), ["Black Carbon Fibre", "Cobalt Green"]);
    assert.equal(hnt?.colours?.some((colour) => /fde/i.test(colour.name)), false);
    for (const model of [...KROSEG_MODELS, ...ARC_STOCK_MODELS, ...MDT_MODELS]) {
      onDisk(model.image);
      for (const colour of model.colours ?? []) {
        if (colour.image) onDisk(colour.image);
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
    for (const card of IBI_FAMILIES) {
      assert.match(card.image, /br-01-ibi-precision-systems\.png$/);
      for (const still of ACTION_STILLS) assert.equal(card.image.includes(still), false, card.image);
      onDisk(card.image);
    }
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
  });
});

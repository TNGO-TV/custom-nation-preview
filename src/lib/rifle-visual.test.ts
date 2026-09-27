import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY } from "./coming-soon-gate.ts";
import {
  ACCESSORIES,
  ACTION_BRANDS,
  ACTION_MODELS,
  BARREL_BRANDS,
  IBI_FAMILIES,
  TRIGGER_LEVERS,
  buildVisualStack,
  emptyBuild,
  type RifleBuild,
} from "./rifle-builder.ts";

const ACTION_STILLS = ["hmb-6.jpg", "ibi-hmb-action", "ultimatum-hmb", "coup-de-grace", "hst-a30", "hybrid-action.jpg", "xylo"];
const BARREL_STILLS = ["deuce-", "rimfire-", "ibi-carbon-fiber", "/images/brand-photography/barrels/", "barrel-fluted", "barrel-stainless"];

function onDisk(src: string) {
  assert.equal(src.startsWith("/images/"), true, src);
  assert.equal(existsSync(new URL(`../../public${src}`, import.meta.url)), true, src);
}

function includesAny(src: string, needles: string[]) {
  return needles.some((needle) => src.includes(needle));
}

describe("configurator visual mapping", () => {
  it("keeps Coming Soon on", () => {
    assert.equal(COMING_SOON_ONLY, true);
  });

  it("gives actions action stills and barrels barrel stills", () => {
    const arc = ACTION_BRANDS.find((item) => item.id === "arc");
    const hmb = ACTION_BRANDS.find((item) => item.id === "ibi-hmb");
    const ibi = BARREL_BRANDS.find((item) => item.id === "ibi");
    const hardy = BARREL_BRANDS.find((item) => item.id === "hardy");
    assert.match(arc?.image ?? "", /coup-de-grace/);
    assert.doesNotMatch(arc?.image ?? "", /xylo/);
    assert.doesNotMatch(arc?.preview ?? "", /xylo/);
    assert.match(ACTION_MODELS.arc[0]?.image ?? "", /coup-de-grace/);
    assert.match(hmb?.image ?? "", /ibi-hmb-action/);
    assert.doesNotMatch(`${hmb?.image} ${hmb?.preview}`, /deuce-|rimfire-|ibi-carbon/);
    assert.match(ACTION_MODELS["ibi-hmb"][0]?.image ?? "", /ibi-hmb-action/);
    assert.match(ibi?.image ?? "", /deuce-left-ss/);
    assert.doesNotMatch(`${ibi?.image} ${ibi?.preview}`, /hmb-6|ibi-hmb-action|ultimatum-hmb|coup-de-grace|xylo/);
    assert.match(hardy?.image ?? "", /barrels\/hardy-carbon-fiber-house/);
    assert.doesNotMatch(hardy?.image ?? "", /hardy-rifle-hybrid|hmb-6/);
    for (const card of [...ACTION_BRANDS, ...BARREL_BRANDS, ...IBI_FAMILIES, ...TRIGGER_LEVERS, ...ACCESSORIES]) {
      if (card.image) onDisk(card.image);
      if (card.preview) onDisk(card.preview);
    }
    for (const card of IBI_FAMILIES) {
      assert.equal(includesAny(card.image, BARREL_STILLS), true, card.image);
      assert.equal(includesAny(card.image, ACTION_STILLS), false, card.image);
    }
    assert.match(TRIGGER_LEVERS[0]?.image ?? "", /triggertech-diamond/);
    assert.doesNotMatch(TRIGGER_LEVERS[0]?.image ?? "", /hst-a30|hmb-6/);
    assert.match(ACCESSORIES.find((item) => item.id === "falcon-s40")?.image ?? "", /falcon-s40i-plus/);
    assert.doesNotMatch(ACCESSORIES.find((item) => item.id === "hardy-can")?.image ?? "", /hardy-rifle-hybrid/);
  });

  it("fills the visual stack with the chosen category photo", () => {
    const empty = buildVisualStack(emptyBuild());
    assert.deepEqual(
      empty.map((frame) => frame.id),
      ["stock", "action", "barrel", "trigger", "glass"],
    );
    for (const frame of empty) {
      assert.equal(frame.chosen, false, frame.id);
      onDisk(frame.src);
    }
    assert.equal(includesAny(empty.find((frame) => frame.id === "barrel")?.src ?? "", ACTION_STILLS), false);
    assert.match(empty.find((frame) => frame.id === "action")?.src ?? "", /coup-de-grace/);
    assert.match(empty.find((frame) => frame.id === "barrel")?.src ?? "", /deuce-left-ss/);
    assert.match(empty.find((frame) => frame.id === "glass")?.src ?? "", /falcon-s40i-plus/);

    const picked: RifleBuild = {
      ...emptyBuild(),
      stockFamily: "xylo",
      actionBrand: "ibi-hmb",
      actionModel: "hmb-tactical",
      barrelBrand: "ibi",
      barrelFamily: "carbon",
      accessories: ["falcon-t50"],
    };
    const stack = buildVisualStack(picked);
    const stock = stack.find((frame) => frame.id === "stock");
    const action = stack.find((frame) => frame.id === "action");
    const barrel = stack.find((frame) => frame.id === "barrel");
    const glass = stack.find((frame) => frame.id === "glass");
    assert.match(stock?.src ?? "", /xylo-custom-nation/);
    assert.equal(stock?.chosen, true);
    assert.match(action?.src ?? "", /ibi-hmb-action/);
    assert.doesNotMatch(action?.src ?? "", /deuce-|xylo/);
    assert.match(barrel?.src ?? "", /ibi-carbon-fiber/);
    assert.equal(includesAny(barrel?.src ?? "", ACTION_STILLS), false);
    assert.match(glass?.src ?? "", /falcon-t50i-plus/);
    assert.equal(glass?.caption, "Falcon T50i+");

    const hardyBarrel = buildVisualStack({
      ...emptyBuild(),
      barrelBrand: "hardy",
      barrelFamily: "Fluted",
    }).find((frame) => frame.id === "barrel");
    assert.match(hardyBarrel?.src ?? "", /barrel-fluted/);
    assert.doesNotMatch(hardyBarrel?.src ?? "", /hmb-6|hybrid-custom-nation|coup-de-grace/);
  });
});

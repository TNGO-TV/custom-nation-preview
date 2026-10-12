import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { isComingSoonAllowedPath } from "./coming-soon-gate.ts";
import { IBI_EMPTY, barrelLists, ibiQuoteRequest, isRimfire, missingFields, needsAction, needsBarrel, type IbiQuoteState } from "./ibi-quote.ts";

const state = (patch: Partial<IbiQuoteState>): IbiQuoteState => ({ ...IBI_EMPTY, ...patch });
const fullBarrel = { calibre: "6.5 Creedmoor", contour: 'MTU .93@26"', length: '26"', twist: "1/8", muzzle: "5/8-24 thread", fluting: "Spiral" };

describe("IBI quote builder", () => {
  it("the first choice decides which sections open", () => {
    assert.deepEqual(missingFields(IBI_EMPTY), ["What you want quoted"]);
    const action = state({ product: "action" });
    assert.equal(needsAction(action), true);
    assert.equal(needsBarrel(action), false);
    const barrel = state({ product: "barrel" });
    assert.equal(needsAction(barrel), false);
    assert.equal(needsBarrel(barrel), true);
    const both = state({ product: "barreled-action" });
    assert.equal(needsAction(both) && needsBarrel(both), true);
  });

  it("an action-only request asks only for action options", () => {
    assert.deepEqual(missingFields(state({ product: "action", action: "hmb-tactical" })), ["Action length", "Hand", "Bolt face", "Finish"]);
    assert.deepEqual(missingFields(state({ product: "action", action: "deuce-2-0" })), ["Finish"]);
    const done = state({ product: "action", action: "hmb-tactical", actionLength: "Short", actionHand: "Right", boltFace: ".480 308", finish: "Black Nitride" });
    assert.deepEqual(missingFields(done), []);
    const request = ibiQuoteRequest(done);
    assert.match(request.message, /ACTION\nModel: IBI HMB Tactical\nLength: Short\nHand: Right\nBolt face: \.480 308\nFinish: Black Nitride/);
    assert.doesNotMatch(request.message, /BARREL/);
    assert.equal(request.lines[0].name, "IBI Action · HMB Tactical");
  });

  it("a barrel-only request asks for fit and rifle, not action options", () => {
    const partial = state({ product: "barrel", ...fullBarrel });
    assert.deepEqual(missingFields(partial), ["Prefit or drop in", "Rifle or action"]);
    const done = state({ product: "barrel", fitType: "Prefit", rifle: "Tikka", ...fullBarrel });
    assert.deepEqual(missingFields(done), []);
    const { message } = ibiQuoteRequest(done);
    assert.match(message, /Fit: Prefit for Tikka/);
    assert.match(message, /Calibre: 6\.5 Creedmoor\nContour: MTU \.93@26"\nLength: 26"\nTwist: 1\/8\nRifling: 5R \(standard\)\nMuzzle: 5\/8-24 thread\nFluting: Spiral/);
    assert.doesNotMatch(message, /ACTION/);
  });

  it("the Deuce 2.0 makes the barreled action a 22LR rimfire barrel", () => {
    const deuce = state({ product: "barreled-action", action: "deuce-2-0" });
    assert.equal(isRimfire(deuce), true);
    const lists = barrelLists(deuce);
    assert.equal(lists.fixedCalibre, ".22LR");
    assert.deepEqual([...lists.materials], ["stainless"]);
    assert.deepEqual(lists.lengths, ['22"', '24"']);
    assert.deepEqual(lists.twists, ["1/16", "1/14", "1/12"]);
    assert.deepEqual(lists.contours, ['Straight .92"', 'Straight 1.02"']);
    const rimfireDone = state({ product: "barreled-action", action: "deuce-2-0", finish: "Satin Blast", contour: 'Straight .92"', length: '22"', twist: "1/16", muzzle: "11° target crown (no thread)" });
    assert.deepEqual(missingFields(rimfireDone), []);
    assert.match(ibiQuoteRequest(rimfireDone).message, /Calibre: \.22LR/);
    assert.doesNotMatch(ibiQuoteRequest(rimfireDone).message, /Fluting/);
    assert.deepEqual(lists.fluting, []);
    assert.deepEqual(lists.muzzles, ["1/2-28 thread", "11° target crown (no thread)"]);
    const hmb = barrelLists(state({ product: "barreled-action", action: "hmb-tactical" }));
    assert.equal(hmb.fixedCalibre, "");
    assert.equal(hmb.materials.length, 2);
    assert.deepEqual(hmb.lengths, ['20"', '22"', '24"', '26"', '28"', '32"']);
    assert.deepEqual(hmb.twists, ["1/10", "1/9", "1/8", "1/7.5", "1/7"]);
    assert.ok(hmb.contours.includes('M24/M40 .90@26"') && hmb.contours.includes('Heavy Palma .92@26"'));
    assert.deepEqual(missingFields(state({ product: "barrel", fitType: "Prefit", rifle: "Sako", ...fullBarrel, calibre: "  " })), ["Calibre"]);
  });

  it("stainless and carbon open different contour menus", () => {
    const carbon = barrelLists(state({ product: "barrel", material: "carbon" }));
    assert.ok(carbon.contours.length > 0 && carbon.contours.every((c) => c.startsWith("Carbon")));
    const stainless = barrelLists(state({ product: "barrel", material: "stainless" }));
    assert.ok(stainless.contours.every((c) => !c.startsWith("Carbon")));
    assert.deepEqual(stainless.fluting, ["None", "Spiral", "Straight"]);
    assert.deepEqual(carbon.fluting, []);
    assert.ok(stainless.muzzles.includes("5/8-24 thread") && stainless.muzzles.some((m) => /crown/.test(m)));
  });

  it("never shows a price, and the page is reachable while Coming Soon is on", () => {
    const done = state({ product: "barreled-action", action: "hmb-tactical", actionLength: "Long", actionHand: "Left", boltFace: ".535 Magnum", finish: "Satin Blast", ...fullBarrel });
    const request = ibiQuoteRequest(done);
    assert.doesNotMatch(request.message, /R\s?\d|ZAR|price|VAT|duty/i);
    assert.match(request.message, /Fit: chambered and fitted to the IBI HMB Tactical/);
    assert.equal(request.source, "ibi-quote-builder");
    assert.ok(isComingSoonAllowedPath("/brands/international-barrels/quote"));
    const page = readFileSync(new URL("../components/ibi-quote-builder.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(page, /money\(|formatZar|parseZar|_cents|priceCents/);
  });
});

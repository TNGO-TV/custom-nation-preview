import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPartQueries, matchPart, orderLineCommands, type CatalogueProduct } from "./odoo-build-match.ts";

/** Real Custom Nation (company 2) product names from Odoo, 12 Oct 2026. */
const catalogue: CatalogueProduct[] = [
  [1, "M12-R700SR", "ARC Xylo Chassis — Right Hand, Short Action Rem 700 footprint (M12-R700SR)"],
  [2, "M12-R700SL", "ARC Xylo Chassis — Left Hand, Short Action Rem 700 footprint (M12-R700SL)"],
  [3, "15TSR2-473FL-FHBK", "ARC Coup De Grâce Bolt Action — Right Hand, Short Action, .473 Standard Bolt Face, 20 MOA (15TSR2-473FL-FHBK)"],
  [4, "15HSR15-535FL-FHBK", "ARC Coup De Grâce Lightweight Bolt Action — Right Hand, Short Action, .535 Magnum Bolt Face, 15 MOA (15HSR15-535FL-FHBK)"],
  [5, "15TSR2-535FL-FHBK", "ARC Coup De Grâce Bolt Action — Right Hand, Short Action, .535 Magnum Bolt Face, 20 MOA (15TSR2-535FL-FHBK)"],
  [6, "SCP-UF-T", "Steel Centrefire Prefits - All Avail Actions /Contours / Calibres — 14-26\" Unfluted - Threaded"],
  [7, "SCP-F-T", "Steel Centrefire Prefits - All Avail Actions /Contours / Calibres — 14-26\" Fluted - Threaded"],
  [8, "TT-D1-F", "Triggertech Diamond Single Stage Trigger - Pro Flat"],
  [9, "TT-D1-C", "Triggertech Diamond Single Stage Trigger - Pro Curved"],
  [10, "106556-TBL", "MDT Chassis - ACC Elite - Rem 700 - SA - RH - TBL"],
  [11, "106556S-TBL", "MDT Chassis - ACC Elite System - Rem 700 - SA - RH - TBL"],
  [12, "PHX205-11", "Grayboe Phoenix — Right Hand Rem 700 LA M5 Universal - fits MTU contour barrels and smaller Painted Olive w/ Black Web"],
  [13, "PHX105-11", "Grayboe Phoenix — Right Hand Rem 700 SA M5 Universal - fits MTU contour barrels and smaller Painted Olive w/ Black Web"],
  [14, "HMB-L-MAG-T-M", "Ultimatum HMB — Long Action - Magnum - Tactical - Matte"],
  [15, "HMB-L-MAG-T-P", "Ultimatum HMB — Long Action - Magnum - Tactical - Polished"],
].map(([id, default_code, name]) => ({ id: id as number, default_code: default_code as string, name: name as string }));

const arc = {
  stockFamily: "arc",
  stockModel: "xylo",
  actionBrand: "arc",
  actionModel: "cdg",
  actionLength: "Short",
  actionHand: "Right",
  actionBoltFace: ".473 308",
  barrelBrand: "ibi",
  barrelFamily: "stainless",
  barrelCalibre: "6 GT",
  barrelThread: "5/8-24",
  barrelFluting: "Spiral",
  triggerKind: "diamond",
  triggerLever: "flat",
  triggerStage: "single",
};

const codes = (build: object) => buildPartQueries(build).map((q) => matchPart(q, catalogue)).map((m) => (m.status === "matched" ? m.product.default_code : m.status));

describe("Odoo build matcher", () => {
  it("resolves every part of a right-hand ARC build to its exact product", () => {
    assert.deepEqual(codes(arc), ["M12-R700SR", "15TSR2-473FL-FHBK", "SCP-F-T", "TT-D1-F"]);
  });

  it("never guesses: a left-hand Coup de Grâce has no product, an unspecified trigger shoe is ambiguous", () => {
    assert.deepEqual(codes({ ...arc, actionHand: "Left", triggerKind: "", triggerLever: "", triggerBrand: "triggertech", triggerModel: "diamond" }), [
      "M12-R700SL",
      "missing",
      "SCP-F-T",
      "ambiguous",
    ]);
  });

  it("picks chassis by Rem 700 footprint, action length, hand and colour", () => {
    assert.deepEqual(codes({ stockFamily: "mdt", stockModel: "elite", stockColour: "titanium-blue", actionBrand: "ibi", actionModel: "hmb-tactical", actionLength: "Short", actionHand: "Right", actionBoltFace: ".480 308" }).slice(0, 1), ["106556-TBL"]);
    assert.deepEqual(
      codes({ stockFamily: "grayboe", stockModel: "phoenix-2", stockColour: "olive-web", actionBrand: "ibi", actionModel: "hmb-tactical", actionLength: "Long", actionHand: "Right", actionBoltFace: ".535 Magnum" }),
      ["PHX205-11", "HMB-L-MAG-T-M"],
    );
  });

  it("writes product lines with the client's choices and note lines for staff", () => {
    const matches = buildPartQueries({ ...arc, actionHand: "Left" }).map((q) => matchPart(q, catalogue));
    const lines = orderLineCommands(matches) as Array<[number, number, Record<string, unknown>]>;
    assert.equal(lines.length, 4);
    assert.equal(lines[0][2].product_id, 2);
    assert.match(String(lines[0][2].name), /Model: Xylo/);
    assert.equal(lines[1][2].display_type, "line_note");
    assert.match(String(lines[1][2].name), /ACTION\nMake: American Rifle Company[\s\S]*Hand: Left[\s\S]*No Odoo product for this choice yet/);
    assert.deepEqual(lines[0][2].tax_ids, [[6, 0, []]]);
    assert.deepEqual(buildPartQueries(undefined), []);
  });
});

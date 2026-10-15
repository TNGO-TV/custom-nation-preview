import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { GO_CUSTOM_CARDS, cardQuoteRequest, cardsFor, fieldOptions, formatRand, missingChoices } from "./go-custom-cards.ts";
import { cardFromPrice, priceRulesFor, type PriceRule } from "./go-custom-price.ts";
import { quoteSections } from "./quote-mail.ts";
import { buildPartQueries } from "./odoo-build-match.ts";

const catalogue = [
  { name: "Ultimatum HMB — Long Action - .308 - Tactical - Matte", list_price: 19925 },
  { name: "Ultimatum HMB — Short Action - .308 - Tactical - Polished", list_price: 18113.92 },
  { name: "Ultimatum HMB — Long Action - .308 - Hunter - Matte", list_price: 15000 },
  { name: "Steel Centrefire Prefits - All Avail Actions /Contours / Calibres — 14-26\" Unfluted - Crowned", list_price: 14038.23 },
  { name: "Triggertech Diamond Single Stage Trigger - Pro Flat", list_price: 7245.44 },
];
const productsFor = (rule: PriceRule) => catalogue.filter((p) => p.name.toLowerCase().includes(rule.terms[0].toLowerCase()));
const card = (id: string) => GO_CUSTOM_CARDS.find((c) => c.id === id)!;

describe("Go Custom cards", () => {
  it("has Jonathan's products on each page", () => {
    assert.equal(cardsFor("barreled-actions").length, 4);
    assert.deepEqual(cardsFor("actions").map((c) => c.title), ["IBI HMB Tactical", "IBI Deuce 2.0", "Coup de Grâce", "HST A30", "HST A30S", "Terminus Zeus", "Terminus Apollo", "Lone Peak Fuzion", "Lone Peak Razor"]);
    assert.deepEqual(cardsFor("barrels").map((c) => c.id), ["ibi-centrefire-steel", "ibi-centrefire-carbon", "ibi-rimfire", "lothar-walther", "proof-research"]);
    assert.equal(cardsFor("specials").length, 5);
    assert.ok(cardsFor("specials").every((c) => c.groups.some((g) => g.fields.some((f) => f.key === "specialTrigger"))));
  });

  it("prices a combination as the sum of each part's lowest matching price, and never shows a build-up", () => {
    // HMB Tactical (hunter excluded by the 'Tactical' term) + steel prefit + Diamond.
    assert.equal(cardFromPrice("hmb-ibi-diamond", productsFor), 39398);
    assert.equal(cardFromPrice("ibi-hmb-tactical", productsFor), 18114);
    assert.equal(cardFromPrice("cdg-ibi-timney", productsFor), null);
    for (const item of GO_CUSTOM_CARDS) {
      assert.equal(priceRulesFor(item.id)?.length, item.parts.length, item.id);
    }
    const client = readFileSync(new URL("./go-custom-cards.ts", import.meta.url), "utf8");
    const page = readFileSync(new URL("../components/go-custom-page.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(client, /terms:|exclude:|lowestPrice|cardFromPrice/);
    assert.doesNotMatch(page, /go-custom-price|cardFromPrice|list_price/);
    assert.equal(formatRand(39398), "R 39 398");
  });

  it("asks for every option and sends a labelled build that Odoo can match part by part", () => {
    const c = card("hmb-ibi-diamond");
    assert.ok(missingChoices(c, {}).includes("Bolt face"));
    const sel = { actionLength: "Short", actionHand: "Right", actionBoltFace: ".480 308", finish: "Black Nitride", barrelCalibre: "6.5 Creedmoor", barrelContour: 'MTU .93@26"', barrelLength: '26"', twist: "1/8", barrelThread: "5/8-24 thread", barrelFluting: "Spiral", triggerStage: "Single stage", triggerShoe: "Flat" };
    assert.deepEqual(missingChoices(c, sel), []);
    const body = cardQuoteRequest(c, sel, "Left-handed shooter friend");
    assert.equal(body.source, "go-custom");
    assert.equal(body.lines.length, 3);
    assert.match(body.lines[0].name, /^IBI HMB Tactical Bolt Action · Length: Short · Hand: Right · Bolt face: \.480 308 · Finish: Black Nitride$/);
    assert.equal(body.build?.barrelThread, "5/8-24");
    assert.equal(body.build?.triggerLever, "flat");
    assert.match(body.message, /Action finish: Black Nitride[\s\S]*Note: Left-handed/);
    const sections = quoteSections({ line_items_json: JSON.stringify(body.lines), build_json: JSON.stringify(body.build) });
    assert.deepEqual(sections.map((s) => s.title), ["Action", "Barrel", "Trigger"]);
    assert.equal(buildPartQueries(body.build).length, 3);
  });

  it("specials map the chosen trigger; parts with no builder match (Proof Research) send labelled lines only", () => {
    const special = cardQuoteRequest(card("special-cdg-lothar"), { specialTrigger: "Timney HIT", triggerStage: "Single stage", actionLength: "Short", actionHand: "Left", actionBoltFace: ".473 308" });
    assert.equal(special.build?.triggerBrand, "timney");
    assert.equal(special.build?.triggerModel, "hit");
    assert.equal(special.build?.barrelBrand, "lothar-walther");
    const proof = cardQuoteRequest(card("special-zeus-proof-pxt"), { specialTrigger: "TriggerTech Diamond", barrelCalibre: "6.5 PRC" });
    assert.equal(proof.build, undefined);
    assert.match(proof.lines[1].name, /^Proof Research PXT Carbon Barrel · Calibre: 6\.5 PRC/);
    const rows = quoteSections({ line_items_json: JSON.stringify(proof.lines) });
    assert.ok(rows.some((s) => s.rows.some(([label, value]) => label === "Calibre" && value === "6.5 PRC")));
  });

  it("the HST special names the action the client chose", () => {
    const body = cardQuoteRequest(card("special-hst-lothar"), { hstModel: "HST A30S", actionHand: "Right", actionBoltFace: ".540 6.5 PRC", specialTrigger: "TriggerTech Diamond", triggerStage: "Two stage" });
    assert.match(body.lines[0].name, /^HST A30S Bolt Action · Hand: Right/);
    assert.equal(body.build?.actionModel, "bolt-b");
  });
});

describe("Go Custom WhatsApp button", () => {
  it("uses the footer South African WhatsApp line, not the phone number", async () => {
    const { readFileSync } = await import("node:fs");
    const page = readFileSync(new URL("../components/go-custom-page.tsx", import.meta.url), "utf8");
    const chrome = readFileSync(new URL("../components/site-chrome.tsx", import.meta.url), "utf8");
    assert.match(chrome, /export const WHATSAPP_SA_HREF = "https:\/\/wa\.me\/27839224211"/);
    assert.match(page, /const WHATSAPP = "https:\/\/wa\.me\/27839224211";/);
    assert.doesNotMatch(page, /wa\.me\/27686373249/);
  });
});

describe("full rifle builds (Specials)", () => {
  it("has a quote card under each full-build photo, with every part on the quote", () => {
    const ids = ["build-arc", "build-grayboe", "build-mdt-hnt26", "build-mdt-acc-elite", "build-mdt-acc-premier"];
    for (const id of ids) assert.ok(GO_CUSTOM_CARDS.find((c) => c.id === id && c.kind === "builds"), id);
    const grayboe = GO_CUSTOM_CARDS.find((c) => c.id === "build-grayboe")!;
    const req = cardQuoteRequest(
      grayboe,
      { stockModel: "Phoenix 2", stockColour: "Olive Web", actionLength: "Short", actionHand: "Right", actionBoltFace: ".480 308", finish: "Matte", barrelCalibre: "6.5 CM", barrelContour: "M24", barrelLength: '26"', twist: "1:8", barrelThread: "5/8-24 thread", barrelFluting: "None", timneyModel: "Timney HIT" },
      "",
    );
    const names = req.lines.map((l) => l.name).join("\n");
    assert.match(names, /Grayboe Phoenix 2 Stock · Colour: Olive Web/);
    assert.match(names, /Timney HIT Trigger/);
    assert.match(names, /MFT Rifle Bag/);
    assert.equal(req.build?.stockFamily, "grayboe");
    assert.equal(req.build?.stockModel, "phoenix-2");
    assert.equal(req.build?.stockColour, "olive-web");
    assert.equal(req.build?.triggerModel, "hit");
    assert.equal(req.build?.accessoryOther, "MFT Rifle Bag");
    const arc = cardQuoteRequest(GO_CUSTOM_CARDS.find((c) => c.id === "build-arc")!, {}, "");
    assert.ok(arc.lines.some((l) => l.name === "ARC Muzzle Brake"));
    assert.ok(arc.lines.some((l) => l.name === "Timney HIT Trigger" && l.stepKey === "trigger"));
    const arcGrip = cardQuoteRequest(GO_CUSTOM_CARDS.find((c) => c.id === "build-arc")!, { stockColour: "Walnut", actionLength: "Short", actionHand: "Right", actionBoltFace: ".473 308" }, "");
    assert.match(arcGrip.message, /ARC Xylo Chassis · Grip: Walnut/);
  });

  it("only offers the colours of the chosen Grayboe stock", () => {
    const colour = GO_CUSTOM_CARDS.find((c) => c.id === "build-grayboe")!.groups[0].fields[1];
    assert.deepEqual(fieldOptions(colour, {}), []);
    assert.ok(fieldOptions(colour, { stockModel: "Core" })!.includes("Dune"));
    assert.ok(!fieldOptions(colour, { stockModel: "Phoenix 2" })!.includes("Dune"));
  });
});

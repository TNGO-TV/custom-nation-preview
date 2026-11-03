import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clientQuoteReadyEmail, clientQuoteReceivedEmail, quoteSections, staffQuoteAcceptedEmail, staffQuoteEmail } from "./quote-mail.ts";

const build = {
  stockFamily: "arc",
  stockModel: "xylo",
  actionBrand: "arc",
  actionModel: "cdg",
  actionLength: "Short",
  actionHand: "Left",
  actionBoltFace: ".473 308",
  barrelBrand: "ibi",
  barrelFamily: "stainless",
  barrelContour: 'Straight Bull 1.25@26"',
  barrelLength: '26"',
  barrelCalibre: "6 GT",
  barrelThread: "5/8-24",
  triggerBrand: "triggertech",
  triggerModel: "diamond",
  triggerStage: "single",
  accessories: [],
  accessoryOther: "",
};

const quote = {
  id: "75701ff4-0000-4000-8000-000000000000",
  full_name: "Test Client",
  email: "client@example.com",
  phone: "27820000000",
  message: "Hi could I please get a quote on this\n\nAvailable on WhatsApp",
  line_items_json: JSON.stringify([{ stepKey: "stock", name: "ARC Xylo" }]),
  build_json: JSON.stringify(build),
  created_at: "2026-10-11T22:23:00.000Z",
};

describe("staff quote email", () => {
  it("lists every build choice on its own labelled line", () => {
    const sections = quoteSections(quote);
    assert.deepEqual(sections.map((s) => s.title), ["Stock", "Action", "Barrel", "Trigger"]);
    const action = Object.fromEntries(sections[1].rows);
    assert.equal(action.Make, "American Rifle Company");
    assert.equal(action.Model, "Coup de Grâce");
    assert.equal(action.Length, "Short");
    assert.equal(action.Hand, "Left");
    assert.equal(action["Bolt face"], ".473 308");
    const barrel = Object.fromEntries(sections[2].rows);
    assert.equal(barrel.Material, "Stainless Steel");
    assert.equal(barrel.Contour, 'Straight Bull 1.25@26"');
    assert.equal(barrel.Calibre, "6 GT");
    assert.equal(barrel.Muzzle, "5/8-24");
    assert.equal(Object.fromEntries(sections[3].rows).Stage, "Single stage");
  });

  it("gives staff a reply-to-client button, WhatsApp and Operations, and keeps the note's line breaks", () => {
    const mail = staffQuoteEmail(quote, ["Staff note"]);
    assert.equal(mail.subject, "New quote request 75701FF4 from Test Client");
    assert.match(mail.html, /href="mailto:client@example\.com\?subject=Your%20Custom%20Nation%20quote%2075701FF4"/);
    assert.match(mail.html, /https:\/\/wa\.me\/27820000000/);
    assert.match(mail.html, /Open in Operations/);
    assert.match(mail.html, /quote on this<br><br>Available on WhatsApp/);
    assert.match(mail.html, /Coup de Grâce/);
    assert.match(mail.text, /Bolt face:\s+\.473 308/);
    assert.match(mail.text, /Phone:\s+\+27820000000/);
    assert.match(mail.text, /Staff note/);
    assert.doesNotMatch(mail.html, /<script/i);
  });

  it("escapes client text and falls back to stored lines without a build", () => {
    const mail = staffQuoteEmail({
      ...quote,
      full_name: "<b>Eve</b>",
      message: "<img src=x>",
      build_json: undefined,
      line_items_json: JSON.stringify([{ name: "Falcon S30i+ 3-30x56i", code: "FAL-S30", qty: 2 }]),
    });
    assert.doesNotMatch(mail.html, /<b>Eve<\/b>|<img src=x>/);
    assert.match(mail.html, /&lt;img src=x&gt;/);
    const [item] = mail.sections;
    assert.deepEqual(item.rows, [["Item", "Falcon S30i+ 3-30x56i"], ["Quantity", "2"], ["Ref", "FAL-S30"]]);
  });

  it("client emails list every choice, hide internal refs and show one total only", () => {
    const received = clientQuoteReceivedEmail(quote);
    assert.equal(received.subject, "We’ve received your quote request (75701FF4)");
    assert.match(received.html, /Hi Test,/);
    assert.match(received.html, /Coup de Grâce/);
    assert.match(received.html, /Bolt face/);
    assert.doesNotMatch(received.html, />Ref</);
    assert.doesNotMatch(received.html, /AM-01|Operations/);
    assert.match(received.html, /sales@customnation\.co\.za/);
    const ready = clientQuoteReadyEmail({ ...quote, total_cents: 12345678 });
    assert.equal(ready.subject, "Your Custom Nation quotation 75701FF4 is ready");
    assert.match(ready.html, /R 123[\s\u00a0]456,78|R 123[\s\u00a0]456\.78/);
    assert.match(ready.html, /Nothing is ordered until you accept/);
    assert.doesNotMatch(ready.text, /\bVAT\b|\bduty\b|margin|ad valorem/i);
    const accepted = staffQuoteAcceptedEmail({ ...quote, total_cents: 100 });
    assert.equal(accepted.subject, "Quote 75701FF4 accepted by Test Client");
    assert.match(accepted.html, /Reply to Test/);
  });
});

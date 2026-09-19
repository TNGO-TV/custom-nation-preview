import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import {
  publicUsaTextHasFormula,
  usaBuyFlow,
  usaBuyPreviewNote,
  usaBuyShellPublicText,
} from "./usa-buy-shell.ts";

function cmsUsaCopy() {
  return JSON.parse(readFileSync(new URL("./usa-data.json", import.meta.url), "utf8")) as {
    heroEyebrow: string;
    heroTitle: string;
    heroBody: string;
    pathIntro: string;
    steps: { title: string; body: string; status: string }[];
    quoteIntro: string;
    quotes: { title: string; body: string; hold: string }[];
    contactIntro: string;
  };
}

describe("Coming Soon gate (M10 lock)", () => {
  it("stays on", () => {
    assert.equal(COMING_SOON_ONLY, true);
  });

  it("keeps the public house on Coming Soon and allows the /usa preview path", () => {
    assert.equal(comingSoonShouldRedirect("/"), false);
    assert.equal(comingSoonShouldRedirect("/usa"), false);
    assert.equal(comingSoonShouldRedirect("/news"), true);
    assert.equal(comingSoonShouldRedirect("/contact"), true);
    assert.equal(comingSoonShouldRedirect("/enquiries"), true);
  });
});

describe("SA → USA buy shell", () => {
  it("walks request → source → quote, then honest ship / customs / pay placeholders", () => {
    assert.deepEqual(
      usaBuyFlow.map((stage) => [stage.id, stage.placeholder]),
      [
        ["ask", false],
        ["source", false],
        ["quote", false],
        ["ship", true],
        ["customs", true],
        ["pay", true],
      ],
    );
  });

  it("does not invent rates, taxes or a public checkout", () => {
    const text = usaBuyShellPublicText();
    assert.equal(publicUsaTextHasFormula(text), false);
    assert.match(text, /quoted per request/i);
    assert.match(text, /confirmed on the quote/i);
    assert.match(text, /no public checkout/i);
    assert.doesNotMatch(text, /add to cart|checkout now|pay online/i);
    assert.match(usaBuyPreviewNote.body, /Coming Soon stays on/i);
  });

  it("keeps CMS /usa copy free of a public formula strip", () => {
    const copy = cmsUsaCopy();
    const text = [
      copy.heroEyebrow,
      copy.heroTitle,
      copy.heroBody,
      copy.pathIntro,
      ...copy.steps.flatMap((step) => [step.title, step.body, step.status]),
      copy.quoteIntro,
      ...copy.quotes.flatMap((card) => [card.title, card.body, card.hold]),
      copy.contactIntro,
    ].join("\n");
    assert.equal(publicUsaTextHasFormula(text), false);
  });
});

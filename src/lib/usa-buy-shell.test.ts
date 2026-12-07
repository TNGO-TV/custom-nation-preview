import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import {
  publicUsaTextHasFormula,
  usaBuyFlow,
  usaBuyShellPublicText,
} from "./usa-buy-shell.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

function cmsUsaCopy() {
  return JSON.parse(readSrc("./usa-data.json")) as {
    heroEyebrow: string;
    heroTitle: string;
    heroBody: string;
    pathTitle: string;
    pathSubtitle: string;
    pathIntro: string;
    steps: { title: string; body: string; status: string }[];
    quoteIntro: string;
    quotes: { title: string; body: string; hold: string }[];
    contactEyebrow: string;
    contactTitle: string;
    contactIntro: string;
  };
}

/** Pretoria as brand / team voice. Address lines (Parktown Estates) stay allowed. */
const PRETORIA_BRAND_MISUSE =
  /\b(?:ask|talk to|tell)\s+pretoria\b|\bpretoria\s+(?:quotes|team|confirms|desk|roots|contact)\b|\b(?:from|with|until|through|start with)\s+pretoria\b|\bthen\s+pretoria\b|\bpretoria\s*\/\s*international|\bpretoria roots\b/i;

/** Rule notes that forbid Pretoria-as-brand are not themselves brand voice. */
const PRETORIA_RULE_NOTE = /no pretoria-town positioning/i;

/** Street / legal letterhead only. */
const PRETORIA_ADDRESS_OK = /71 Louis Trichardt Street|Parktown Estates,\s*Pretoria/i;

/** Do not invent or list branch cities. Johannesburg in Africa/Johannesburg is timezone only. */
const INVENTED_BRANCH_CITIES =
  /branches across|branches in|four cities|4 cities|cape town|durban|bloemfontein|sandton|centurion/i;

const UI_COPY_FILES = [
  "./usa-buy-shell.ts",
  "./usa-data.json",
  "./homepage-data.json",
  "./coming-soon-gate.ts",
  "../components/usa-page.tsx",
  "../components/landed-cost-calculator.tsx",
  "../components/site-chrome.tsx",
  "../routes/about.tsx",
  "../routes/contact.tsx",
  "../../data/cms-seed.json",
];

const ARCHIVED_COPY_FILES = [
  "../../docs/archive/HANDOFF.md",
  "../../docs/archive/HANDOFF-20260918-EVENING.md",
  "../../docs/archive/HANDOFF-20260919-MORNING.md",
  "../../docs/handoffs/TASK-2-PROVENANCE.md",
  "../../docs/handoffs/task-2-evidence/audit.json",
];

const TREE_COPY_FILES = [...UI_COPY_FILES, ...ARCHIVED_COPY_FILES];

describe("Coming Soon gate (M10 lock)", () => {
  it("stays off now the site is live (19 Oct 2026)", () => {
    assert.equal(COMING_SOON_ONLY, false);
  });

  it("serves the public house and /usa without the wall", () => {
    assert.equal(comingSoonShouldRedirect("/"), false);
    assert.equal(comingSoonShouldRedirect("/usa"), false);
    assert.equal(comingSoonShouldRedirect("/news"), false);
    assert.equal(comingSoonShouldRedirect("/contact"), false);
    assert.equal(comingSoonShouldRedirect("/about"), false);
    // With the wall off nothing redirects, even a path outside the allowlist (unknown paths 404 instead).
    assert.equal(comingSoonShouldRedirect("/enquiries"), false);
  });
});

describe("SA → USA buy shell", () => {
  it("walks browse, import arranged, then booking confirmed", () => {
    assert.deepEqual(
      usaBuyFlow.map((stage) => [stage.id, stage.placeholder]),
      [
        ["ask", false],
        ["source", false],
        ["quote", false],
      ],
    );
  });

  it("does not invent rates, taxes or a public checkout", () => {
    const text = usaBuyShellPublicText();
    assert.equal(publicUsaTextHasFormula(text), false);
    assert.match(text, /payment follows when you accept the quote/i);
    assert.match(text, /arranges the import/i);
    assert.match(text, /Prices appear on these cards when live/);
    assert.match(text, /Request a quote/);
    assert.match(text, /Request received\. We will send your quote/);
    assert.doesNotMatch(text, /\bYou pay\b/);
    assert.doesNotMatch(text, /\bYou buy\b/);
    assert.match(text, /Price when live/);
    assert.doesNotMatch(text, /no public checkout/i);
    assert.doesNotMatch(text, /add to cart|checkout now|pay online|payfast|stripe/i);
    assert.doesNotMatch(text, /Coming Soon stays on/i);
    assert.doesNotMatch(text, /\[PLACEHOLDER/i);
    assert.doesNotMatch(text, /one South African figure/i);
    assert.doesNotMatch(text, /stand-in/i);
    assert.doesNotMatch(text, /The request\./);
  });

  it("keeps CMS /usa copy free of a public formula strip", () => {
    const copy = cmsUsaCopy();
    const text = [
      copy.heroEyebrow,
      copy.heroTitle,
      copy.heroBody,
      copy.pathTitle,
      copy.pathIntro,
      ...copy.steps.flatMap((step) => [step.title, step.body, step.status]),
      copy.quoteIntro,
      ...copy.quotes.flatMap((card) => [card.title, card.body, card.hold]),
      copy.contactIntro,
    ].join("\n");
    assert.equal(publicUsaTextHasFormula(text), false);
  });
});

describe("CN M13: Pretoria is address only — Custom Nation voice", () => {
  it("keeps Coming Soon off", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
  });

  it("removes Pretoria-as-brand phrases from public and staff UI copy", () => {
    const shell = usaBuyShellPublicText();
    assert.doesNotMatch(shell, PRETORIA_BRAND_MISUSE);
    assert.match(shell, /Booking confirmed/);
    assert.match(shell, /Import arranged/);
    assert.match(shell, /Custom Nation arranges the import/);
    assert.doesNotMatch(shell, /Custom Nation confirms a quote/);
    assert.doesNotMatch(shell, /Custom Nation takes the request/);

    const copy = cmsUsaCopy();
    const cmsText = [
      copy.heroBody,
      copy.pathTitle,
      copy.pathIntro,
      ...copy.steps.flatMap((step) => [step.title, step.body]),
      copy.quoteIntro,
    ].join("\n");
    assert.doesNotMatch(cmsText, PRETORIA_BRAND_MISUSE);
    assert.match(copy.heroTitle, /USA prices in rand/);
    assert.match(copy.pathTitle, /Booking confirmed/);
    assert.match(copy.steps[1].title, /Import arranged/);
    assert.doesNotMatch(cmsText, /\bYou (?:pay|buy|choose)\b/);

    for (const rel of TREE_COPY_FILES) {
      const source = readSrc(rel);
      const lines = source.split("\n");
      for (const [index, line] of lines.entries()) {
        if (PRETORIA_BRAND_MISUSE.test(line)) {
          assert.fail(`${rel}:${index + 1} uses Pretoria as brand voice: ${line.trim()}`);
        }
      }
    }
  });

  it("leaves Africa/Johannesburg timezone and allows address-only Pretoria", () => {
    assert.match(readSrc("./za-time.ts"), /ZA_TIME_ZONE = "Africa\/Johannesburg"/);
    assert.match(readSrc("./workspace.ts"), /from "\.\/za-time"/);
    assert.match(readSrc("./news.ts"), /from "\.\/za-time"/);
    for (const rel of TREE_COPY_FILES) {
      const source = readSrc(rel);
      const lines = source.split("\n");
      for (const [index, line] of lines.entries()) {
        if (!/\bPretoria\b/i.test(line)) continue;
        if (PRETORIA_ADDRESS_OK.test(line) || PRETORIA_RULE_NOTE.test(line)) continue;
        assert.fail(`${rel}:${index + 1} names Pretoria outside an address or rule note: ${line.trim()}`);
      }
    }
  });

  it("does not list or invent branch cities — this site is central command", () => {
    const about = readSrc("../components/about-page.tsx");
    assert.match(about, /official production channel for Swartland Armory/);
    assert.doesNotMatch(about, /branches across the country/);
    for (const rel of UI_COPY_FILES) {
      const source = readSrc(rel);
      if (INVENTED_BRANCH_CITIES.test(source)) {
        assert.fail(`${rel} lists or invents branch cities`);
      }
    }
  });
});

const ASK_SLOGAN = /\b(?:ask|talk to)\s+(?:pretoria|custom nation)\b/i;

describe("CN M17: /usa adult Custom Nation voice", () => {
  it("keeps Coming Soon off and /usa public", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.equal(comingSoonShouldRedirect("/usa"), false);
  });

  it("drops Ask/Talk-to slogans and writes central-command copy", () => {
    const copy = cmsUsaCopy();
    const cmsText = [
      copy.heroEyebrow,
      copy.heroTitle,
      copy.heroBody,
      copy.pathTitle,
      copy.pathIntro,
      ...copy.steps.flatMap((step) => [step.title, step.body, step.status]),
      copy.quoteIntro,
      ...copy.quotes.flatMap((card) => [card.title, card.body, card.hold]),
      copy.contactIntro,
    ].join("\n");
    const shell = usaBuyShellPublicText();
    const page = readSrc("../components/usa-page.tsx");
    const route = readSrc("../routes/usa.tsx");

    assert.doesNotMatch(cmsText, ASK_SLOGAN);
    assert.doesNotMatch(shell, ASK_SLOGAN);
    assert.doesNotMatch(page, ASK_SLOGAN);
    assert.doesNotMatch(cmsText, /found something not on this site/i);
    assert.doesNotMatch(cmsText, /that is what this page is for/i);
    assert.doesNotMatch(cmsText, /ask custom nation|talk to custom nation|ask pretoria/i);
    assert.match(copy.heroTitle, /USA prices in rand/);
    assert.match(copy.heroBody, /Custom Nation arranges the import/);
    assert.match(copy.heroBody, /Live prices in rand/);
    assert.match(copy.pathTitle, /Booking confirmed/);
    assert.match(copy.pathSubtitle, /Import arranged/);
    assert.match(copy.pathIntro, /shown in rand/i);
    assert.match(copy.pathIntro, /accept a quote/i);
    assert.match(copy.steps[0].title, /^Browse$/);
    assert.match(copy.steps[2].title, /Booking confirmed/);
    assert.match(copy.steps[2].body, /Payment follows when you accept the quote/);
    assert.match(copy.contactEyebrow, /Next step/);
    assert.match(copy.contactTitle, /Browse live prices/);
    assert.match(copy.contactIntro, /confirm your booking/i);
    assert.match(shell, /payment follows when you accept the quote/i);
    assert.doesNotMatch(cmsText, /\bYou (?:pay|buy|choose)\b/);
    assert.doesNotMatch(shell, /\bYou (?:pay|buy)\b/);
    assert.doesNotMatch(page, /See the line/);
    // Rebuilt from Figma (13 Oct 2026), copy rewritten in #143/#149: quote only, no prices on the public page.
    assert.match(page, /DON'T WAIT\. SEND A LINK\./);
    assert.match(page, /Send us the link below/);
    assert.match(page, /1 Million\+ products\. <strong>A single destination\.<\/strong>/);
    assert.doesNotMatch(page, /View prices|prices in rand|R \d/);
    // SEO pass (#153): the /usa title and description live in public-seo.ts.
    assert.match(route, /seoForPath\("\/usa"\)/);
    const seo = readSrc("./public-seo.ts");
    assert.match(seo, /"\/usa": \{\s*title: "SA–USA \| Custom Nation"/);
    assert.match(seo, /Anything from the US, sourced and quoted for you\./);
    assert.match(page, /sourced and quoted for you/);
    assert.doesNotMatch(route, /Buy from the USA/);
    assert.equal(publicUsaTextHasFormula(route), false);
    assert.match(shell, /\bPrice\b/);
    assert.match(shell, /ZAR/);
    assert.doesNotMatch(cmsText, /no public checkout/i);
    assert.doesNotMatch(shell, /no public checkout/i);
    assert.equal(publicUsaTextHasFormula(cmsText), false);
    assert.equal(publicUsaTextHasFormula(shell), false);
    assert.equal(publicUsaTextHasFormula(page), false);
  });
});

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

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

function cmsUsaCopy() {
  return JSON.parse(readSrc("./usa-data.json")) as {
    heroEyebrow: string;
    heroTitle: string;
    heroBody: string;
    pathTitle: string;
    pathIntro: string;
    steps: { title: string; body: string; status: string }[];
    quoteIntro: string;
    quotes: { title: string; body: string; hold: string }[];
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
  "../components/coming-soon-home.tsx",
  "../components/full-home.tsx",
  "../components/site-chrome.tsx",
  "../routes/about.tsx",
  "../routes/contact.tsx",
  "../../data/cms-seed.json",
];

const ARCHIVED_COPY_FILES = [
  "../../HANDOFF.md",
  "../../HANDOFF-20260918-EVENING.md",
  "../../HANDOFF-20260919-MORNING.md",
  "../../docs/handoffs/TASK-2-PROVENANCE.md",
  "../../docs/handoffs/task-2-evidence/audit.json",
];

const TREE_COPY_FILES = [...UI_COPY_FILES, ...ARCHIVED_COPY_FILES];

describe("Public site gate after owner-authorized opening", () => {
  it("stays on", () => {
    assert.equal(COMING_SOON_ONLY, false);
  });

  it("allows the homepage, USA, news, contact and enquiries", () => {
    assert.equal(comingSoonShouldRedirect("/"), false);
    assert.equal(comingSoonShouldRedirect("/usa"), false);
    assert.equal(comingSoonShouldRedirect("/news"), false);
    assert.equal(comingSoonShouldRedirect("/contact"), false);
    assert.equal(comingSoonShouldRedirect("/enquiries"), false);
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
  it("keeps the public site open", () => {
    assert.equal(COMING_SOON_ONLY, false);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
  });

  it("removes Pretoria-as-brand phrases from public and staff UI copy", () => {
    const shell = usaBuyShellPublicText();
    assert.doesNotMatch(shell, PRETORIA_BRAND_MISUSE);
    assert.match(shell, /Custom Nation confirms a quote/);
    assert.match(shell, /Custom Nation takes the request/);
    assert.match(shell, /Request\. Source\. Quote/);

    const copy = cmsUsaCopy();
    const cmsText = [
      copy.heroBody,
      copy.pathTitle,
      copy.pathIntro,
      ...copy.steps.flatMap((step) => [step.title, step.body]),
      copy.quoteIntro,
    ].join("\n");
    assert.doesNotMatch(cmsText, PRETORIA_BRAND_MISUSE);
    assert.match(copy.heroTitle, /The SA–USA path/);
    assert.match(copy.pathTitle, /Off the catalogue/);
    assert.match(copy.steps[1].title, /The confirmation/);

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
    assert.match(readSrc("./workspace.ts"), /timeZone: "Africa\/Johannesburg"/);
    assert.match(readSrc("./news.ts"), /timeZone: "Africa\/Johannesburg"/);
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
    const about = readSrc("../routes/about.tsx");
    assert.match(about, /Custom Nation central command/);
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
  it("opens the public site and USA path", () => {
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

    assert.doesNotMatch(cmsText, ASK_SLOGAN);
    assert.doesNotMatch(shell, ASK_SLOGAN);
    assert.doesNotMatch(page, ASK_SLOGAN);
    assert.doesNotMatch(cmsText, /found something not on this site/i);
    assert.doesNotMatch(cmsText, /that is what this page is for/i);
    assert.doesNotMatch(cmsText, /ask custom nation|talk to custom nation|ask pretoria/i);
    assert.match(copy.heroTitle, /The SA–USA path/);
    assert.match(copy.heroBody, /One South African figure/);
    assert.match(copy.pathIntro, /No public checkout/);
    assert.match(shell, /no public checkout/);
    assert.equal(publicUsaTextHasFormula(cmsText), false);
    assert.equal(publicUsaTextHasFormula(shell), false);
  });
});

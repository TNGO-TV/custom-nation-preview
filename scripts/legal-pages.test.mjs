import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function read(rel) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

test("Coming Soon stays on and legal paths are allowlisted", () => {
  const gate = read("../src/lib/coming-soon-gate.ts");
  assert.match(gate, /export const COMING_SOON_ONLY = true/);
  assert.match(gate, /"\/privacy"/);
  assert.match(gate, /"\/terms"/);
  assert.match(gate, /"\/terms-of-use"/);
  assert.doesNotMatch(gate, /COMING_SOON_ONLY = false/);
});

test("privacy route publishes the Privacy Notice for The Tactical Nation, Inc", () => {
  const route = read("../src/routes/privacy.tsx");
  assert.match(route, /Privacy Notice \| Custom Nation/);
  assert.match(route, /The Tactical Nation, Inc/);
  assert.match(route, /privacy-notice\.md/);
  assert.doesNotMatch(route, /Pty\) Ltd/);
});

test("terms routes and both footers link the three legal pages", () => {
  const terms = read("../src/routes/terms.tsx");
  const use = read("../src/routes/terms-of-use.tsx");
  const chrome = read("../src/components/site-chrome.tsx");
  assert.match(terms, /createFileRoute\("\/terms"\)/);
  assert.match(use, /createFileRoute\("\/terms-of-use"\)/);
  assert.equal(chrome.split("<LegalFooterLinks />").length - 1, 2);
  assert.match(chrome, /href="\/terms">Terms and Conditions/);
  assert.match(chrome, /href="\/terms-of-use">Terms of Use/);
  assert.match(chrome, /href="\/privacy">Privacy/);
});

test("published markdown keeps site paths and carries the owner's facts, no placeholders", () => {
  const terms = read("../src/content/legal/terms-and-conditions.md");
  const use = read("../src/content/legal/terms-of-use.md");
  const privacy = read("../src/content/legal/privacy-notice.md");
  assert.match(terms, /\]\(\/terms-of-use\)/);
  assert.match(terms, /\]\(\/privacy\)/);
  assert.match(use, /\]\(\/terms\)/);
  assert.match(use, /\]\(\/privacy\)/);
  assert.doesNotMatch(`${terms}\n${use}\n${privacy}`, /\.md\)/);
  const all = `${terms}\n${use}\n${privacy}`;
  assert.doesNotMatch(all, /UNKNOWN/);
  assert.doesNotMatch(all, /alerts@thetacticalnation\.com/);
  for (const doc of [terms, use, privacy]) {
    assert.match(doc, /Swartland Armory \(Pty\) Ltd is a registered firearms dealer in South Africa\./);
    assert.match(doc, /Custom Nation \(Pty\) Ltd is the official production channel for Swartland Armory \(Pty\) Ltd\./);
    assert.match(doc, /owned by The Tactical Nation, Inc\., a registered company based at 111B South Governors Drive, Dover, Delaware\./);
    assert.match(doc, /sales@customnation\.co\.za/);
    assert.match(doc, /068 637 3249/);
  }
  assert.match(privacy, /The Tactical Nation, Inc/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import { publicUsaTextHasFormula } from "./usa-buy-shell.ts";
import {
  FORBIDDEN_HOUSE_OFFERINGS,
  HOUSE_LOGIN,
  HOUSE_NAV,
  comingSoonCopy,
} from "./house-launch.ts";

function homepageFileCopy() {
  return JSON.parse(readSrc("./homepage-data.json")) as {
    heroBody: string;
    experienceBody2: string;
    usaBody: string;
  };
}

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const houseFiles = [
  readSrc("./homepage.ts"),
  readSrc("./homepage-data.json"),
  readSrc("./coming-soon-gate.ts"),
  readSrc("../components/coming-soon-home.tsx"),
  readSrc("../components/full-home.tsx"),
  readSrc("../components/site-chrome.tsx"),
  readSrc("../routes/index.tsx"),
];

describe("CN M12 house launch-ready (Coming Soon ON)", () => {
  it("never flips the Coming Soon gate off", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
  });

  it("keeps /news closed to the public and leaves the house paths open", () => {
    assert.equal(comingSoonShouldRedirect("/"), false);
    assert.equal(comingSoonShouldRedirect("/brands"), false);
    assert.equal(comingSoonShouldRedirect("/brands/hardy"), false);
    assert.equal(comingSoonShouldRedirect("/customise"), false);
    assert.equal(comingSoonShouldRedirect("/usa"), false);
    assert.equal(comingSoonShouldRedirect("/account"), false);
    assert.equal(comingSoonShouldRedirect("/news"), true);
    assert.equal(comingSoonShouldRedirect("/news/hst-mechanik-arrives"), true);
    assert.equal(comingSoonShouldRedirect("/contact"), true);
    assert.equal(comingSoonShouldRedirect("/about"), true);
  });

  it("keeps paint matching studio gone — no route or CTA", () => {
    const routes = readSrc("../routeTree.gen.ts");
    assert.doesNotMatch(routes, /paint-matching|matching-studio|\/studio/i);
    for (const source of houseFiles) {
      assert.doesNotMatch(source, /paint matching studio|matching studio/i);
    }
  });

  it("uses the coherent house nav: Brands / Customise / SA-USA / login", () => {
    assert.deepEqual(
      HOUSE_NAV.map((item) => [item.label, item.href]),
      [
        ["Brands", "/brands"],
        ["Customise", "/customise"],
        ["SA-USA", "/usa"],
      ],
    );
    assert.deepEqual([HOUSE_LOGIN.label, HOUSE_LOGIN.href], ["Login", "/account"]);
    const chrome = readSrc("../components/site-chrome.tsx");
    assert.match(chrome, /HOUSE_NAV/);
    assert.match(chrome, /HOUSE_LOGIN/);
    assert.match(chrome, /PUBLIC_CLIENT_LOGIN/);
    assert.doesNotMatch(chrome, /Our Brands|Build Your Rifle|Client login/);
  });

  it("tightens Coming Soon + house copy and drops leftover gimmicks", () => {
    assert.equal(comingSoonCopy.kicker, "Coming Soon");
    assert.match(comingSoonCopy.lead, /precision rifle house/i);
    assert.doesNotMatch(comingSoonCopy.lead, FORBIDDEN_HOUSE_OFFERINGS);
    assert.doesNotMatch(comingSoonCopy.kicker, FORBIDDEN_HOUSE_OFFERINGS);

    const house = homepageFileCopy();
    assert.match(house.heroBody, /precision rifle house/i);
    assert.doesNotMatch(house.heroBody, FORBIDDEN_HOUSE_OFFERINGS);
    assert.doesNotMatch(house.experienceBody2, FORBIDDEN_HOUSE_OFFERINGS);
    assert.doesNotMatch([house.heroBody, house.experienceBody2, house.usaBody].join("\n"), /\d+\s*[–-]\s*\d+\s*%|\d+\s*%/);
    assert.equal(publicUsaTextHasFormula(house.heroBody + house.experienceBody2 + house.usaBody), false);

    for (const source of houseFiles) {
      assert.doesNotMatch(source, FORBIDDEN_HOUSE_OFFERINGS);
    }
  });
});

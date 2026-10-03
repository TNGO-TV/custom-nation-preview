import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";
import { homeMediaFit } from "./home-media.ts";

function readSrc(rel: string) {
  return readFileSync(new URL(rel, import.meta.url), "utf8");
}

const houseSweep = [
  readSrc("../components/full-home.tsx"),
  readSrc("../components/coming-soon-home.tsx"),
  readSrc("../components/home-builder.tsx"),
  readSrc("../components/news-sidebar.tsx"),
  readSrc("../components/site-chrome.tsx"),
  readSrc("./homepage.ts"),
  readSrc("./homepage-data.json"),
  readSrc("../routeTree.gen.ts"),
];

describe("CN M12 audit: FullHome already here, Coming Soon covers it", () => {
  it("leaves COMING_SOON_ONLY true — FullHome stays covered", () => {
    assert.equal(COMING_SOON_ONLY, true);
    assert.match(readSrc("./coming-soon-gate.ts"), /export const COMING_SOON_ONLY = true/);
    assert.match(
      readSrc("./coming-soon-gate.ts"),
      /To reveal FullHome publicly: flip COMING_SOON_ONLY to false/,
    );
    const index = readSrc("../routes/index.tsx");
    const home = readSrc("../components/public-home.tsx");
    assert.match(index, /comingSoon \? <PublicHome \/> : <FullHome \/>/);
    assert.doesNotMatch(index, /Coming soon/);
    assert.match(home, /Custom Nation\. Precision rifles\. South Africa\./);
    assert.match(home, /Hardy, Grayboe, Kroseg, MDT, ARC, IBI, HST, Falcon\./);
    assert.match(home, /href="\/customise"/);
    assert.match(home, /href="\/brands"/);
    assert.doesNotMatch(home, /coming soon/i);
    assert.doesNotMatch(home, /while the public pages finish/);
    assert.equal(comingSoonShouldRedirect("/news"), true);
    assert.equal(comingSoonShouldRedirect("/"), false);
  });

  it("keeps the 63feb49 FullHome structure: hero, brand strips, SA–USA, specials, builder, news", () => {
    const home = readSrc("../components/full-home.tsx");
    assert.match(home, /className="hero house-hero"/);
    assert.match(home, /className="brand-strips home-houses"/);
    assert.match(home, /className="usa-home"/);
    assert.match(home, /specials-home-band/);
    assert.match(home, /<HomeBuilder \/>/);
    assert.match(home, /<NewsSidebar \/>/);
    assert.match(home, /Build a rifle/);
    assert.doesNotMatch(home, /Why Choose Us|THE LATEST TRENDS|paint matching/i);
  });

  it("keeps homepage news as one featured-plus-list desk wired to Ops articles", () => {
    const home = readSrc("../components/full-home.tsx");
    const desk = readSrc("../components/news-sidebar.tsx");
    assert.equal(home.split("<NewsSidebar").length - 1, 1);
    assert.match(home, /className="section wrap news-home"/);
    assert.match(desk, /className="news-desk"/);
    assert.match(desk, /className="news-desk-grid"/);
    assert.match(desk, /className="news-feature"/);
    assert.match(desk, /className="news-feature-shade"/);
    assert.match(desk, /className="news-desk-list"/);
    assert.match(desk, /className="news-list-copy"/);
    assert.doesNotMatch(desk, /article\.body/);
  });

  it("puts FullHome photos in fixed home-frame wells", () => {
    const home = readSrc("../components/full-home.tsx");
    const builder = readSrc("../components/home-builder.tsx");
    const css = readSrc("../styles.css");
    const frames = readSrc("../styles/full-home.css");
    assert.match(home, /<HomeFrame /);
    assert.match(builder, /home-frame home-frame-cover/);
    assert.match(css, /@import "\.\/styles\/full-home\.css"/);
    assert.match(frames, /aspect-ratio: 16 \/ 10/);
    assert.match(frames, /\.home-frame-cover img \{\s*object-fit: cover;/);
    assert.match(frames, /\.home-frame-contain img \{\s*object-fit: contain;/);
  });

  it("covers field stills and contains marks or cutouts", () => {
    assert.equal(homeMediaFit("/images/brand-photography/grayboe/halo-field.jpg"), "cover");
    assert.equal(homeMediaFit("/images/ibi/deuce-hero.jpg"), "cover");
    assert.equal(homeMediaFit("/images/brands/mdt.svg"), "contain");
    assert.equal(homeMediaFit("/images/collection/hst-a30.png"), "contain");
    assert.equal(homeMediaFit("/images/voere/lbw-hunter.png"), "contain");
    assert.equal(homeMediaFit("/images/brands/mdt/root/MDT-Hero-One.jpg"), "cover");
    assert.equal(homeMediaFit("/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg"), "contain");
    assert.equal(homeMediaFit("/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg"), "contain");
    assert.equal(homeMediaFit("/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg"), "cover");
  });

  it("wires the FullHome news desk to published Ops articles for launch day", () => {
    const desk = readSrc("../components/news-sidebar.tsx");
    const loader = readSrc("../../server/public-content.ts");
    assert.match(desk, /usePublishedContent/);
    assert.match(desk, /articles\.slice\(0, 3\)/);
    assert.match(desk, /href=\{`\/news\/\$\{featured\.slug\}`\}/);
    assert.match(loader, /Published news comes from Operations/);
    assert.match(loader, /row\.kind === "article"/);
    assert.match(loader, /articles: articles\.length \? articles : files\.articles/);
  });

  it("does not allowlist public /news while Coming Soon is on", () => {
    assert.equal(comingSoonShouldRedirect("/news"), true);
    assert.equal(comingSoonShouldRedirect("/news/hst-mechanik-arrives"), true);
    assert.equal(comingSoonShouldRedirect("/"), false);
    const gate = readSrc("./coming-soon-gate.ts");
    assert.doesNotMatch(gate, /"\/news"/);
  });

  it("keeps paint matching studio gone — no route or house CTA", () => {
    for (const source of houseSweep) {
      assert.doesNotMatch(source, /paint matching studio|matching studio|\/paint-matching/i);
    }
  });
});

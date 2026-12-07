import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function loadSeo() {
  const script = `
    import { robotsTxt, comingSoonSitemapXml, emptyNewsSitemapXml, HIDDEN_PATHS } from "./src/lib/public-seo.ts";
    process.stdout.write(JSON.stringify({
      wall: robotsTxt(true),
      open: robotsTxt(false),
      map: comingSoonSitemapXml("2026-10-16"),
      news: emptyNewsSitemapXml(),
      hidden: HIDDEN_PATHS,
    }));
  `;
  const raw = execFileSync(
    process.execPath,
    ["--import", "./scripts/node-test-hooks.mjs", "--experimental-strip-types", "--input-type=module", "-e", script],
    { cwd: root, encoding: "utf8" },
  );
  return JSON.parse(raw);
}

/** Longest matching robots.txt path wins. Allow wins a tie. `$` is end-of-path. */
function robotsAllows(robots, path) {
  const rules = robots
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("Allow:") || line.startsWith("Disallow:"));
  let bestLength = -1;
  let allow = true;
  for (const rule of rules) {
    const isAllow = rule.startsWith("Allow:");
    const pattern = rule.slice(rule.indexOf(":") + 1).trim();
    if (!pattern) continue;
    const end = pattern.endsWith("$");
    const bare = end ? pattern.slice(0, -1) : pattern;
    const matches = end ? path === bare : path.startsWith(bare);
    if (!matches) continue;
    if (pattern.length > bestLength || (pattern.length === bestLength && isAllow)) {
      bestLength = pattern.length;
      allow = isAllow;
    }
  }
  return allow;
}

const seo = loadSeo();
const shopPaths = ["/about", "/contact", "/customise", "/usa", "/brands", "/brands/mdt", "/news", "/news/story", "/specials", "/specials/rifle", "/go-custom/actions", "/privacy", "/terms"];

test("Coming Soon is off for the public launch", () => {
  assert.match(read("src/lib/coming-soon-gate.ts"), /export const COMING_SOON_ONLY = false/);
});

test("while the wall is up, robots allows only the homepage", () => {
  assert.equal(robotsAllows(seo.wall, "/"), true);
  for (const path of shopPaths) assert.equal(robotsAllows(seo.wall, path), false, path);
  for (const path of seo.hidden) {
    assert.equal(robotsAllows(seo.wall, path), false, path);
    assert.equal(robotsAllows(seo.wall, `${path}/extra`), false, path);
  }
  assert.equal(robotsAllows(seo.wall, "/operations"), false);
  assert.equal(robotsAllows(seo.wall, "/account"), false);
  assert.equal(robotsAllows(seo.wall, "/api/quote"), false);
  assert.doesNotMatch(seo.wall, /news-sitemap/);
  assert.match(seo.wall, /Sitemap: https:\/\/customnation\.co\.za\/sitemap\.xml/);
});

test("when the wall is off, public pages are allowed and hidden pages are not", () => {
  assert.equal(robotsAllows(seo.open, "/"), true);
  assert.equal(robotsAllows(seo.open, "/specials"), true);
  assert.equal(robotsAllows(seo.open, "/specials/package"), true);
  assert.equal(robotsAllows(seo.open, "/usa"), true);
  assert.equal(robotsAllows(seo.open, "/brands/mdt"), true);
  assert.equal(robotsAllows(seo.open, "/sale"), false);
  assert.equal(robotsAllows(seo.open, "/calculator"), false);
  assert.equal(robotsAllows(seo.open, "/suppressors"), false);
  // Store: staff preview only while it is built (25 Nov 2026).
  // The hidden store is not named in robots.txt (that would advertise it); it 404s for the public and is noindex for staff.
  assert.doesNotMatch(seo.open, /\/store/);
  assert.equal(robotsAllows(seo.open, "/collection/rifle"), false);
  assert.equal(robotsAllows(seo.open, "/operations/sa-usa"), false);
  assert.match(seo.open, /news-sitemap\.xml/);
  assert.equal(read("public/robots.txt"), seo.open);
});

test("the wall sitemap lists the homepage and nothing behind it", () => {
  const locs = [...seo.map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locs, ["https://customnation.co.za/"]);
  assert.match(seo.map, /<lastmod>2026-10-16<\/lastmod>/);
  for (const path of [...shopPaths, ...seo.hidden]) {
    assert.equal(seo.map.includes(`https://customnation.co.za${path}`), false, path);
  }
  assert.equal(seo.news.includes("<loc>"), false);
  const sitemap = read("src/lib/sitemap.ts");
  assert.match(sitemap, /if \(COMING_SOON_ONLY\) return comingSoonSitemapXml/);
  for (const path of seo.hidden) assert.equal(sitemap.includes(`"${path}"`), false, path);
});

test("search tags stay noindex while Coming Soon is on, and hidden pages stay noindex after", () => {
  assert.match(read("src/lib/seo.ts"), /const index = !COMING_SOON_ONLY && options\?\.index !== false/);
  const home = read("src/routes/index.tsx");
  assert.match(home, /COMING_SOON_TITLE/);
  assert.match(home, /COMING_SOON_DESCRIPTION/);
  assert.match(home, /index: false/);
  assert.match(home, /HOME_SEO/);
  assert.match(read("src/lib/public-seo.ts"), /Rooted in South Africa\. Connected to the world\./);
  const wall = read("src/components/coming-soon-home.tsx");
  assert.match(wall, /export const COMING_SOON_TITLE = "Coming soon \| Custom Nation"/);
  assert.match(wall, /export const COMING_SOON_DESCRIPTION =\n {2}"We are moving customnation\.co\.za onto a new home\. The full brand site will be back shortly\. In the meantime you can still reach the team by email or phone\."/);
  assert.match(wall, /\{COMING_SOON_DESCRIPTION\}/);
  for (const file of ["suppressors.tsx", "optics.tsx", "get-triggered.tsx", "sale.tsx", "calculator.tsx"]) {
    assert.match(read(`src/routes/${file}`), /index: false/, file);
  }
  assert.match(read("src/routes/experience.tsx"), /noindex, nofollow/);
  assert.match(read("src/routes/collection.$slug.tsx"), /noindex, nofollow/);
  assert.doesNotMatch(read("src/routes/sale.tsx"), /COMING_SOON_ONLY/);
});

test("public titles and descriptions are unique and do not describe the pricing formula", () => {
  const script = `
    import { PUBLIC_PAGE_SEO, brandSeo, HOME_SEO } from "./src/lib/public-seo.ts";
    const titles = [...Object.values(PUBLIC_PAGE_SEO).map((p) => p.title), ...Object.values(brandSeo).map((p) => p.title)];
    const descriptions = [...Object.values(PUBLIC_PAGE_SEO).map((p) => p.description), ...Object.values(brandSeo).map((p) => p.description)];
    process.stdout.write(JSON.stringify({ titles, descriptions, home: HOME_SEO.title }));
  `;
  const raw = execFileSync(
    process.execPath,
    ["--import", "./scripts/node-test-hooks.mjs", "--experimental-strip-types", "--input-type=module", "-e", script],
    { cwd: root, encoding: "utf8" },
  );
  const { titles, descriptions, home } = JSON.parse(raw);
  for (const title of titles) {
    assert.ok(title.length <= 60, `title too long (${title.length}): ${title}`);
  }
  for (const description of descriptions) {
    assert.ok(description.length <= 155, `description too long (${description.length}): ${description}`);
  }
  const uniqueTitles = new Set(titles);
  assert.equal(uniqueTitles.size, titles.length, `duplicate title in ${titles.join(" | ")}`);
  const uniqueDescriptions = new Set(descriptions);
  assert.equal(uniqueDescriptions.size, descriptions.length, `duplicate description in ${descriptions.join(" | ")}`);
  assert.equal(home, "Custom Nation | Precision Rifles, Components & SA\u2013USA");
  assert.ok(titles.includes("About us | Custom Nation"));
  assert.ok(titles.includes("SA\u2013USA | Custom Nation"));
  assert.match(read("src/lib/public-seo.ts"), /Rooted in South Africa\. Connected to the world\./);
  assert.doesNotMatch(read("src/lib/public-seo.ts"), /\bad valorem\b|margin multiplier/i);
  assert.match(read("src/components/coming-soon-home.tsx"), /COMING_SOON_TITLE = "Coming soon \| Custom Nation"/);
  const sitemap = read("src/lib/sitemap.ts");
  assert.equal(sitemap.includes('"/terms-of-use"'), false, "/terms-of-use redirects to /terms and stays out of sitemap");
  assert.equal(sitemap.includes('"/terms"'), true, "/terms stays in sitemap");
});

test("the worker serves robots and the wall sitemaps from the Coming Soon flag", () => {
  const worker = read("server/middleware/custom-nation-access.ts");
  assert.match(worker, /path === "\/robots\.txt"/);
  assert.match(worker, /robotsTxt\(\)/);
  assert.match(worker, /if \(COMING_SOON_ONLY\)/);
  assert.match(worker, /comingSoonSitemapXml\(SITEMAP_REVISION\)/);
  assert.match(worker, /emptyNewsSitemapXml\(\)/);
  const plugin = read("scripts/cms-api-plugin.mjs");
  assert.match(plugin, /serveSeoDocument/);
  assert.match(plugin, /\/robots\.txt/);
  assert.match(plugin, /\/sitemap\.xml/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("every exclusive brand has a unique title and description", () => {
  // Since the SEO pass (#153) brand-seo.ts only re-exports; the brand titles live in public-seo.ts.
  const seo = readFileSync(new URL("../src/lib/public-seo.ts", import.meta.url), "utf8");
  const src = seo.slice(seo.indexOf("export const brandSeo"));
  const slugs = [
    "hardy",
    "grayboe",
    "kroseg",
    "mdt",
    "american-rifle-company",
    "international-barrels",
    "voere",
    "hst-mechanik",
    "falcon-optics",
  ];
  const titles = new Set();
  const descriptions = new Set();
  for (const slug of slugs) {
    const key = slug.includes("-") ? `"${slug}"` : slug;
    const block = src.slice(src.indexOf(`${key}:`));
    const title = block.match(/title:\s*"([^"]+)"/)?.[1] ?? "";
    const description = block.match(/description:\s*"([^"]+)"/)?.[1] ?? "";
    assert.ok(title, `${slug} title empty`);
    assert.ok(description, `${slug} description empty`);
    assert.ok(title.length >= 50 && title.length <= 60, `${slug} title length ${title.length}`);
    assert.ok(description.length >= 140 && description.length <= 160, `${slug} description length ${description.length}`);
    assert.equal(titles.has(title), false, `duplicate title ${title}`);
    assert.equal(descriptions.has(description), false);
    titles.add(title);
    descriptions.add(description);
  }
});

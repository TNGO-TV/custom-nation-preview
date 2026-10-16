import { chromium } from "playwright";
const browser = await chromium.launch({ headless: true });
const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

async function bands(path, sel) {
  await p.goto("http://127.0.0.1:8080" + path, { waitUntil: "networkidle" });
  return p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)];
    return {
      scroll: document.documentElement.scrollHeight,
      nl: document.querySelector(".hb-newsletter")?.offsetHeight,
      ft: document.querySelector("footer")?.offsetHeight,
      bands: els.map((e) => ({
        cls: (e.className || "").toString().slice(0, 55),
        id: e.id,
        h: e.offsetHeight,
        pad: getComputedStyle(e).paddingTop + "/" + getComputedStyle(e).paddingBottom,
      })),
    };
  }, sel);
}

console.log("SA-USA", JSON.stringify(await bands("/usa", "main > section, main > .usa-band, .hb-hero, .hb-index"), null, 2));
console.log("GC-BA", JSON.stringify(await bands("/go-custom/barreled-actions", "main > section, .gc-band, .gc-intro, .hb-hero, .hb-index"), null, 2));
console.log("HARDY", JSON.stringify(await bands("/brands/hardy", "main > section, .hh-model, .hb-hero, .hb-index, .hb-overview, .hb-gear"), null, 2));
await browser.close();

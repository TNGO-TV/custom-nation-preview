import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
// use sharp if available else skip composite via playwright canvas
import { execSync } from "child_process";

const BASE = process.env.CN_BASE || "http://127.0.0.1:8080";
const OUT = "/workspace/cn-audit2/verify-20261015";
const AUDIT = "/workspace/cn-audit2";
const W = 1440;

const PAGES = [
  { id: "ibi-quote-builder", path: "/brands/international-barrels/quote", figmaH: 4661 },
  { id: "about", path: "/about", figmaH: 2385 },
  { id: "homepage", path: "/", figmaH: 10381 },
  { id: "contact", path: "/contact", figmaH: 2417 },
  { id: "sa-usa", path: "/usa", figmaH: 4883 },
  { id: "go-custom-barreled-actions", path: "/go-custom/barreled-actions", figmaH: 7220 },
  { id: "go-custom-actions", path: "/go-custom/actions", figmaH: 8124 },
  { id: "go-custom-barrels", path: "/go-custom/barrels", figmaH: 6117 },
  { id: "hardy", path: "/brands/hardy", figmaH: 12661 },
];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const results = [];

for (const page of PAGES) {
  const dir = join(OUT, page.id);
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: W, height: 900 },
    deviceScaleFactor: 1,
  });
  const p = await ctx.newPage();
  await p.goto(BASE + page.path, { waitUntil: "networkidle", timeout: 120000 });
  await p.waitForTimeout(800);
  const metrics = await p.evaluate(() => {
    const imgs = [...document.images];
    let totalPixels = 0;
    let transferApprox = 0;
    const oversized = [];
    for (const img of imgs) {
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;
      totalPixels += w * h;
      const dw = img.clientWidth || 0;
      const dh = img.clientHeight || 0;
      if (w > dw * 2.2 + 40 && dw > 40) {
        oversized.push({ src: (img.currentSrc || img.src || "").slice(-80), w, h, displayW: dw, displayH: dh });
      }
    }
    // sum decoded from performance
    let transferBytes = 0;
    try {
      for (const e of performance.getEntriesByType("resource")) {
        if (/\.(?:avif|webp|jpe?g|png)(?:\?|$)/i.test(e.name) || e.name.includes("/images/")) {
          transferBytes += e.transferSize || e.encodedBodySize || 0;
        }
      }
    } catch {}
    return {
      scrollHeight: document.documentElement.scrollHeight,
      imgCount: imgs.length,
      totalPixels,
      transferBytes,
      oversized: oversized.slice(0, 15),
      lazy: imgs.filter((i) => i.loading === "lazy").length,
    };
  });
  const localPath = join(dir, "local.png");
  await p.screenshot({ path: localPath, fullPage: true });
  // viewport fold
  await p.screenshot({ path: join(dir, "local-viewport.png"), fullPage: false });

  // copy figma reference if present
  const figmaSrc = join(AUDIT, page.id, "figma.png");
  const figmaDst = join(dir, "figma.png");
  if (existsSync(figmaSrc)) {
    execSync(`cp "${figmaSrc}" "${figmaDst}"`);
  }

  // side-by-side with magick/convert if available
  const delta = metrics.scrollHeight - page.figmaH;
  const deltaPct = (delta / page.figmaH) * 100;
  let sbs = null;
  if (existsSync(figmaDst)) {
    try {
      const sbsPath = join(dir, "side-by-side-full.png");
      // scale both to same width, stack or side
      execSync(
        `python3 - <<'PY'
from PIL import Image
fig = Image.open("${figmaDst}").convert("RGB")
loc = Image.open("${localPath}").convert("RGB")
w = 720
fig = fig.resize((w, int(fig.height * w / fig.width)), Image.Resampling.LANCZOS)
loc = loc.resize((w, int(loc.height * w / loc.width)), Image.Resampling.LANCZOS)
h = max(fig.height, loc.height)
canvas = Image.new("RGB", (w * 2 + 8, h), (30, 30, 30))
canvas.paste(fig, (0, 0))
canvas.paste(loc, (w + 8, 0))
canvas.save("${sbsPath}", optimize=True)
print("${sbsPath}")
PY`,
        { shell: "/bin/bash" }
      );
      sbs = sbsPath;
      // fold side-by-side (top 900)
      const foldPath = join(dir, "side-by-side-fold.png");
      execSync(
        `python3 - <<'PY'
from PIL import Image
fig = Image.open("${figmaDst}").convert("RGB")
loc = Image.open("${localPath}").convert("RGB")
w = 720
fh = int(900 * w / 1440)
fig = fig.crop((0,0,fig.width,min(900,fig.height))).resize((w, fh), Image.Resampling.LANCZOS)
loc = loc.crop((0,0,loc.width,min(900,loc.height))).resize((w, fh), Image.Resampling.LANCZOS)
canvas = Image.new("RGB", (w * 2 + 8, fh), (30, 30, 30))
canvas.paste(fig, (0, 0))
canvas.paste(loc, (w + 8, 0))
canvas.save("${foldPath}", optimize=True)
PY`,
        { shell: "/bin/bash" }
      );
    } catch (e) {
      console.error("sbs failed", page.id, e.message);
    }
  }

  const row = {
    page: page.id,
    path: page.path,
    figma_h: page.figmaH,
    local_h: metrics.scrollHeight,
    delta_h: delta,
    delta_pct: Math.round(deltaPct * 10) / 10,
    within_2pct: Math.abs(deltaPct) <= 2.0,
    imgCount: metrics.imgCount,
    totalPixels: metrics.totalPixels,
    transferBytes: metrics.transferBytes,
    oversized: metrics.oversized.length,
    side_by_side: sbs,
    local_png: localPath,
  };
  results.push(row);
  console.log(
    `${page.id}: local=${metrics.scrollHeight} figma=${page.figmaH} delta=${deltaPct.toFixed(1)}% px=${metrics.totalPixels} bytes=${metrics.transferBytes}`
  );
  await ctx.close();
}

writeFileSync(join(OUT, "height-compare.json"), JSON.stringify(results, null, 2));
writeFileSync(join(OUT, "scroll-profile.json"), JSON.stringify(results, null, 2));
console.log("wrote", join(OUT, "height-compare.json"));
await browser.close();

#!/usr/bin/env node
/**
 * Deploy guard: every /images/... path the site references must ship.
 *
 * Some brand photography is gitignored, so a clean checkout (GitHub Actions)
 * can be missing files that the live site serves today. For each referenced
 * image that is missing locally, copy it from the live site. If the live site
 * has it but we cannot get it, fail: deploying would remove a live photo.
 * If the live site does not have it either, warn only (nothing gets worse).
 *
 *   node scripts/ensure-images.mjs [liveOrigin]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LIVE = (process.argv[2] || "https://customnation.co.za").replace(/\/$/, "");
const IMAGE_RE = /\/images\/[^"'`)\s?#]+\.(?:jpe?g|png|webp|avif|svg|gif)/g;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "archive" && name !== "node_modules") walk(p, out);
    } else if (/\.(tsx?|jsx?|css|json)$/.test(name) && !/\.test\./.test(name)) {
      out.push(p);
    }
  }
  return out;
}

const refs = new Set();
for (const file of walk(join(ROOT, "src"))) {
  for (const m of readFileSync(file, "utf8").matchAll(IMAGE_RE)) refs.add(decodeURI(m[0]));
}

const missing = [...refs].filter((p) => !existsSync(join(ROOT, "public", p)));
let restored = 0;
const failed = [];
const notLive = [];

for (const p of missing) {
  const url = LIVE + encodeURI(p);
  try {
    const res = await fetch(url, { redirect: "follow" });
    const type = res.headers.get("content-type") || "";
    if (res.status === 404 || (res.ok && type.includes("text/html"))) {
      notLive.push(p);
      continue;
    }
    if (!res.ok || !type.startsWith("image/")) {
      failed.push(`${p} (HTTP ${res.status}, ${type || "no type"})`);
      continue;
    }
    const dest = join(ROOT, "public", p);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    restored++;
  } catch (err) {
    failed.push(`${p} (${err.message})`);
  }
}

console.log(
  `images referenced: ${refs.size}, missing locally: ${missing.length}, restored from live: ${restored}`,
);
for (const p of notLive) console.log(`::warning title=Image missing (also missing live)::${p}`);
if (failed.length) {
  for (const f of failed) console.log(`::error title=Live image could not be restored::${f}`);
  console.error("Refusing to continue: deploying now would remove photos that are live today.");
  process.exit(1);
}

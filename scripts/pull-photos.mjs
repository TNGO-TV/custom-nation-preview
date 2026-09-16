#!/usr/bin/env node
/** Pull Drive files from src/lib/photo-drop.json onto dest paths and into .output/public.
 *  Uses CUSTOM_NATION_GOOGLE_TOKEN from the environment when present. Never commit that token. */
import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(new URL("..", import.meta.url).pathname);
const drop = JSON.parse(await readFile(resolve(root, "src/lib/photo-drop.json"), "utf8"));
const maxEdge = drop.resize?.maxEdge || 2400;
const quality = drop.resize?.quality || 90;
const token = process.env.CUSTOM_NATION_GOOGLE_TOKEN || process.env.GOOGLE_ACCESS_TOKEN || "";

function run(cmd, args) {
  return spawnSync(cmd, args, { encoding: "utf8" });
}

function download(id, dest) {
  const tmp = `${dest}.part`;
  let ok = false;
  if (token) {
    const pull = run("curl", [
      "-sSL",
      "-H",
      `Authorization: Bearer ${token}`,
      "-L",
      "-o",
      tmp,
      `https://www.googleapis.com/drive/v3/files/${id}?alt=media`,
    ]);
    ok = pull.status === 0;
  }
  if (!ok) {
    const gdown = run("which", ["gdown"]);
    if (gdown.status === 0) {
      const pull = run("gdown", ["--fuzzy", `https://drive.google.com/uc?id=${id}`, "-O", tmp]);
      ok = pull.status === 0;
    }
  }
  if (!ok) {
    const cookie = `${tmp}.cookie`;
    run("curl", ["-sSL", "-c", cookie, "-o", `${tmp}.html`, `https://drive.google.com/uc?export=download&id=${id}`]);
    const html = run("cat", [`${tmp}.html`]).stdout || "";
    const confirm = html.match(/confirm=([0-9A-Za-z_-]+)/)?.[1];
    const args = ["-sSL", "-b", cookie, "-c", cookie, "-L", "-o", tmp];
    if (confirm) {
      args.push(`https://drive.google.com/uc?export=download&id=${id}&confirm=${confirm}`);
    } else {
      args.push(`https://drive.google.com/uc?export=download&id=${id}`);
    }
    const curl = run("curl", args);
    ok = curl.status === 0;
    run("rm", ["-f", cookie, `${tmp}.html`]);
  }
  if (!ok) throw new Error(`download failed ${id}`);
  const head = run("file", ["-b", tmp]).stdout || "";
  if (/HTML|ASCII text/i.test(head)) throw new Error(`got HTML not an image ${id}`);
  const magick = run("which", ["magick"]);
  if (magick.status === 0) {
    const out = run("magick", [tmp, "-auto-orient", "-resize", `${maxEdge}x${maxEdge}>`, "-quality", String(quality), dest]);
    if (out.status !== 0) throw new Error(`magick failed ${dest}`);
    run("rm", ["-f", tmp]);
  } else {
    run("mv", [tmp, dest]);
  }
}

let ok = 0;
let fail = 0;
console.log("worker", drop.worker || "custom-nation");
console.log("origin", drop.origin || "https://customnation.co.za");
console.log("driveFolder", drop.driveFolder || "");
for (const item of drop.copy) {
  const dest = resolve(root, item.dest);
  await mkdir(dirname(dest), { recursive: true });
  try {
    const existing = await stat(dest).catch(() => null);
    if (!existing || existing.size < 8000) {
      download(item.id, dest);
    }
    const info = await stat(dest);
    const outDest = resolve(root, item.dest.replace(/^public\//, ".output/public/"));
    await mkdir(dirname(outDest), { recursive: true });
    await copyFile(dest, outDest);
    console.log("ok", item.model, info.size);
    ok += 1;
  } catch (err) {
    console.error("fail", item.name, err.message);
    fail += 1;
  }
}
console.log(`done ok=${ok} fail=${fail}`);
process.exit(fail && !ok ? 1 : 0);

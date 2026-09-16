#!/usr/bin/env node
/** Pull Drive files from src/lib/photo-drop.json onto dest paths.
 *  Always uses confirm=t. Rejects HTML. Converts leftover AVIF dests.
 *  Token stays in env, never in GitHub. */
import { mkdir, readFile, stat } from "node:fs/promises";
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

function sniff(path) {
  const head = run("python3", [
    "-c",
    `p=open(${JSON.stringify(path)},'rb').read(16); import sys;\n` +
      `sys.stdout.write('jpeg' if p.startswith(b'\\xff\\xd8\\xff') else 'png' if p.startswith(b'\\x89PNG') else 'avif' if p[4:8]==b'ftyp' else 'html' if p[:9].lower().startswith(b'<!doctype') or p[:5].lower()==b'<html' else 'bin')`,
  ]).stdout.trim();
  return head || "bin";
}

function finishImage(work, dest) {
  const magick = run("which", ["magick"]);
  if (magick.status === 0) {
    const out = run("magick", [work, "-auto-orient", "-resize", `${maxEdge}x${maxEdge}>`, "-quality", String(quality), dest]);
    if (work !== dest) run("rm", ["-f", work]);
    if (out.status !== 0) throw new Error(`magick failed ${dest}`);
    return;
  }
  const py = run("python3", [
    "-c",
    `from PIL import Image; im=Image.open(${JSON.stringify(work)}); im=im.convert('RGB') if im.mode not in ('RGB','L') else im; w,h=im.size; m=max(w,h); scale=${maxEdge}/m if m>${maxEdge} else 1; im=im.resize((max(1,int(w*scale)), max(1,int(h*scale))), Image.LANCZOS) if scale<1 else im; im.save(${JSON.stringify(dest)}, 'JPEG', quality=${quality}, optimize=True)`,
  ]);
  if (work !== dest) run("rm", ["-f", work]);
  if (py.status !== 0) throw new Error(`resize failed ${dest}: ${py.stderr}`);
}

function convertAvif(src, dest) {
  const work = `${dest}.from-avif.jpg`;
  const conv = run("ffmpeg", ["-y", "-i", src, "-q:v", "3", work]);
  if (conv.status !== 0) {
    run("rm", ["-f", work]);
    throw new Error(`avif convert failed ${src}: ${conv.stderr || conv.stdout || "ffmpeg missing"}`);
  }
  finishImage(work, dest);
}

function download(id, dest) {
  const tmp = `${dest}.part`;
  let ok = false;
  if (token) {
    const pull = run("curl", [
      "-sSL",
      "-A",
      "Mozilla/5.0",
      "-H",
      `Authorization: Bearer ${token}`,
      "-L",
      "-o",
      tmp,
      `https://www.googleapis.com/drive/v3/files/${id}?alt=media`,
    ]);
    ok = pull.status === 0;
    if (ok && sniff(tmp) === "html") ok = false;
  }
  if (!ok) {
    const pull = run("curl", [
      "-sSL",
      "-A",
      "Mozilla/5.0",
      "-L",
      "-o",
      tmp,
      `https://drive.google.com/uc?export=download&id=${id}&confirm=t`,
    ]);
    ok = pull.status === 0;
  }
  if (!ok) throw new Error(`download failed ${id}`);
  const kind = sniff(tmp);
  if (kind === "html" || kind === "bin") {
    run("rm", ["-f", tmp]);
    throw new Error(`got ${kind} not an image ${id}`);
  }
  if (kind === "avif") {
    convertAvif(tmp, dest);
    run("rm", ["-f", tmp]);
    return;
  }
  if (kind === "png" || kind === "jpeg") {
    finishImage(tmp, dest);
    return;
  }
  run("rm", ["-f", tmp]);
  throw new Error(`unsupported image ${kind} ${id}`);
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
    const existingKind = existing ? sniff(dest) : "";
    const tooSmall = !existing || existing.size < 8000;
    const dirty = existingKind === "html" || existingKind === "bin" || existingKind === "" || existingKind === "avif";
    if (tooSmall || dirty) {
      if (existingKind === "avif") {
        try {
          convertAvif(dest, dest);
        } catch {
          download(item.id, dest);
        }
      } else {
        download(item.id, dest);
      }
    }
    const info = await stat(dest);
    const proved = sniff(dest);
    if (proved !== "jpeg" && proved !== "png") throw new Error(`dest not jpeg/png (${proved})`);
    console.log("ok", item.model, info.size, proved);
    ok += 1;
  } catch (err) {
    console.error("fail", item.name, err.message);
    fail += 1;
  }
}
console.log(`done ok=${ok} fail=${fail}`);
process.exit(fail ? 1 : 0);

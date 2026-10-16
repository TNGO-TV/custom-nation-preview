import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const IMAGES = join(ROOT, "public/images");
const OUT = join(IMAGES, "_resp");
const MANIFEST_PATH = join(ROOT, "src/lib/image-srcset.json");
/** File size floor for candidates; dimension check below also admits smaller high-res files. */
const MIN_BYTES = 200_000;
const MIN_EDGE = 1600;
let manifest = {};
try {
  manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
} catch {
  manifest = {};
}

function probeSize(file) {
  return new Promise((resolve) => {
    const child = spawn("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("exit", () => {
      const [w, h] = String(out).trim().split(",").map((n) => Number(n) || 0);
      resolve({ w, h });
    });
  });
}

async function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === "_resp" || name === "originals") continue;
    const stat = statSync(path);
    if (stat.isDirectory()) await walk(path, files);
    else if (/\.(jpe?g|png|webp|avif)$/i.test(name)) {
      if (stat.size < MIN_BYTES) continue;
      const { w, h } = await probeSize(path);
      if (Math.max(w, h) >= MIN_EDGE || stat.size >= 1_200_000) files.push(path);
    }
  }
  return files;
}

function run(args) {
  return new Promise((resolve) => {
    const child = spawn("ffmpeg", args, { stdio: "ignore" });
    child.on("exit", (code) => resolve(code === 0));
  });
}

async function pool(items, limit, worker) {
  const queue = [...items];
  const runners = Array.from({ length: limit }, async () => {
    while (queue.length) await worker(queue.shift());
  });
  await Promise.all(runners);
}

const files = await walk(IMAGES);
console.log(`optimising ${files.length} images`);

const force = process.env.FORCE_RESP === "1";
await pool(files, 3, async (file) => {
  const rel = `/${relative(join(ROOT, "public"), file)}`.replaceAll("\\", "/");
  const stem = relative(IMAGES, file).replace(extname(file), "").replaceAll("/", "__");
  if (!force && manifest[rel]?.avif && manifest[rel]?.webp) {
    console.log("skip", rel);
    return;
  }
  const webp1920 = join(OUT, `${stem}-1920.webp`);
  const webp1280 = join(OUT, `${stem}-1280.webp`);
  const avif1920 = join(OUT, `${stem}-1920.avif`);
  mkdirSync(dirname(webp1920), { recursive: true });
  const scale = "scale='min(1920,iw)':-2:flags=lanczos";
  const scale1280 = "scale='min(1280,iw)':-2:flags=lanczos";
  const ok1920 = await run(["-y", "-i", file, "-vf", scale, "-c:v", "libwebp", "-quality", "82", webp1920]);
  const ok1280 = await run(["-y", "-i", file, "-vf", scale1280, "-c:v", "libwebp", "-quality", "80", webp1280]);
  const okAvif = await run(["-y", "-i", file, "-vf", scale, "-c:v", "libsvtav1", "-crf", "32", "-preset", "8", avif1920]);
  if (!ok1920 || !ok1280) {
    console.error("webp failed", rel);
    return;
  }
  const probe = await new Promise((resolve) => {
    const child = spawn("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", webp1920], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("exit", () => resolve(out.trim()));
  });
  const [width, height] = String(probe).split(",").map((n) => Number(n) || 0);
  const webpSrc = `/images/_resp/${stem}-1280.webp`;
  manifest[rel] = {
    src: webpSrc,
    width: width || 1920,
    height: height || 1080,
    webp: `/images/_resp/${stem}-1920.webp 1920w, ${webpSrc} 1280w`,
    ...(okAvif ? { avif: `/images/_resp/${stem}-1920.avif 1920w` } : {}),
  };
  console.log("ok", rel);
});

writeFileSync(join(ROOT, "src/lib/image-srcset.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`wrote ${Object.keys(manifest).length} variants`);

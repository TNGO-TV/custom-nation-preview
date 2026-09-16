#!/usr/bin/env node
/** Pull Drive files listed in src/lib/photo-drop.json onto SEO dest paths.
 *  Owner already uploaded. This is the only photo step on the VPS. */
import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(new URL("..", import.meta.url).pathname);
const drop = JSON.parse(await readFile(resolve(root, "src/lib/photo-drop.json"), "utf8"));
const maxEdge = drop.resize?.maxEdge || 2400;
const quality = drop.resize?.quality || 90;

function download(id, dest) {
  const url = `https://drive.google.com/uc?export=download&id=${id}`;
  const tmp = `${dest}.part`;
  const curl = spawnSync(
    "curl",
    ["-fsSL", "-L", "--retry", "3", "-o", tmp, url],
    { stdio: "inherit" },
  );
  if (curl.status !== 0) throw new Error(`download failed ${id}`);
  const magick = spawnSync("which", ["magick"]);
  if (magick.status === 0) {
    const out = spawnSync(
      "magick",
      [tmp, "-auto-orient", "-resize", `${maxEdge}x${maxEdge}>`, "-quality", String(quality), dest],
      { stdio: "inherit" },
    );
    if (out.status !== 0) throw new Error(`magick failed ${dest}`);
    spawnSync("rm", ["-f", tmp]);
  } else {
    spawnSync("mv", [tmp, dest]);
  }
}

for (const item of drop.copy) {
  const dest = resolve(root, item.dest);
  await mkdir(dirname(dest), { recursive: true });
  console.log(item.model, "→", item.dest);
  try {
    download(item.id, dest);
  } catch (err) {
    console.error("skip", item.name, err.message);
  }
}
console.log("done");

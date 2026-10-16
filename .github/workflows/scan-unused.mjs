// Report source files nothing in the live app reaches.
// This script only writes a report. It does not delete files.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outPath = process.argv[2] || "/tmp/unused-code-report.txt";
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".output",
  "dist",
  "build",
  ".wrangler",
]);
const TEXT_EXT = new Set([
  ".ts",
  ".tsx",
  ".mjs",
  ".js",
  ".cjs",
  ".mts",
  ".cts",
  ".css",
  ".json",
  ".html",
  ".md",
  ".yml",
  ".yaml",
  ".sh",
  ".py",
  ".txt",
  ".jsonc",
]);
const RESOLVE_EXT = [
  ".tsx",
  ".ts",
  ".mts",
  ".mjs",
  ".jsx",
  ".js",
  ".cjs",
  ".css",
  ".json",
  ".yaml",
  ".yml",
  ".sh",
  ".py",
  ".html",
];
const CODE_ROOTS = ["src", "server", "scripts"];
const SKIP_READ = new Set(["package-lock.json"]);

function walk(dir, acc = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.isFile()) acc.push(full);
  }
  return acc;
}

const allFiles = walk(root);
const fileSet = new Set(allFiles);
const relOf = new Map(allFiles.map((abs) => [abs, path.relative(root, abs).split(path.sep).join("/")]));

function isText(abs) {
  const rel = relOf.get(abs) || "";
  if (SKIP_READ.has(path.basename(abs))) return false;
  if (rel.startsWith("public/")) return false;
  return TEXT_EXT.has(path.extname(abs));
}

const textCache = new Map();
function readText(abs) {
  if (textCache.has(abs)) return textCache.get(abs);
  if (!isText(abs)) {
    textCache.set(abs, null);
    return null;
  }
  const stat = fs.statSync(abs);
  if (stat.size > 1_500_000) {
    textCache.set(abs, null);
    return null;
  }
  const text = fs.readFileSync(abs, "utf8");
  textCache.set(abs, text);
  return text;
}

function resolveExisting(absBase) {
  const cleaned = absBase.split("?")[0].split("#")[0];
  const tries = [cleaned];
  for (const ext of RESOLVE_EXT) tries.push(cleaned + ext);
  for (const ext of RESOLVE_EXT) tries.push(path.join(cleaned, "index" + ext));
  for (const candidate of tries) {
    if (fileSet.has(candidate)) return candidate;
  }
  return null;
}

function resolveSpec(fromAbs, spec) {
  const bare = spec.split("?")[0].split("#")[0];
  if (bare.startsWith("@/")) {
    return resolveExisting(path.join(root, "src", bare.slice(2)));
  }
  if (bare.startsWith(".")) {
    return resolveExisting(path.resolve(path.dirname(fromAbs), bare));
  }
  return null;
}

function specsIn(text) {
  const flat = text.replace(/\r?\n/g, " ");
  const found = [];
  const patterns = [
    /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g,
    /require\(\s*['"]([^'"]+)['"]\s*\)/g,
    /new URL\(\s*['"]([^'"]+)['"]/g,
    /@import\s+['"]([^'"]+)['"]/g,
  ];
  for (const pattern of patterns) {
    for (const match of flat.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

function pathMentions(text) {
  const found = [];
  const pattern = /(?:src|server|scripts|public)\/[A-Za-z0-9_./$-]+\.[A-Za-z0-9]+/g;
  for (const match of text.matchAll(pattern)) found.push(match[0]);
  return found;
}

function reachable(seeds) {
  const seen = new Set();
  const queue = [];
  for (const seed of seeds) {
    if (fileSet.has(seed)) queue.push(seed);
  }
  while (queue.length > 0) {
    const current = queue.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    const text = readText(current);
    if (!text) continue;
    for (const spec of specsIn(text)) {
      const resolved = resolveSpec(current, spec);
      if (resolved && !seen.has(resolved)) queue.push(resolved);
    }
    for (const rel of pathMentions(text)) {
      const abs = path.join(root, rel);
      if (fileSet.has(abs) && !seen.has(abs)) queue.push(abs);
    }
  }
  return seen;
}

function underCode(abs) {
  const rel = relOf.get(abs) || "";
  return CODE_ROOTS.some((prefix) => rel === prefix || rel.startsWith(prefix + "/"));
}

function isTest(abs) {
  return /\.test\.(tsx?|mjs|jsx?)$/.test(path.basename(abs));
}

function isDeclaration(abs) {
  return /\.d\.(ts|mts)$/.test(path.basename(abs));
}

const appSeeds = [];
const testSeeds = [];
for (const abs of allFiles) {
  const rel = relOf.get(abs);
  if (rel.startsWith("src/routes/")) appSeeds.push(abs);
  if (rel === "src/router.tsx" || rel === "src/routeTree.gen.ts" || rel === "src/styles.css") {
    appSeeds.push(abs);
  }
  if (rel === "vite.config.ts" || rel === "eslint.config.mjs" || rel === "wrangler.jsonc" || rel === "startup.sh") {
    appSeeds.push(abs);
  }
  if (rel.startsWith(".github/workflows/") && (rel.endsWith(".yml") || rel.endsWith(".yaml") || rel.endsWith(".sh"))) {
    appSeeds.push(abs);
  }
  if (isTest(abs)) testSeeds.push(abs);
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const packageText = fs.readFileSync(path.join(root, "package.json"), "utf8");
for (const rel of pathMentions(packageText)) {
  const abs = path.join(root, rel);
  if (fileSet.has(abs)) appSeeds.push(abs);
}
for (const script of Object.values(packageJson.scripts || {})) {
  const hits = String(script).match(/(?:src|server|scripts)\/[A-Za-z0-9_./$-]+\.[A-Za-z0-9]+/g) || [];
  for (const rel of hits) {
    const abs = path.join(root, rel);
    if (fileSet.has(abs)) appSeeds.push(abs);
  }
}

const fromApp = reachable(appSeeds);
const fromTests = reachable(testSeeds);
const fromAll = new Set([...fromApp, ...fromTests]);

const lines = [];
lines.push("UNUSED CODE SCAN");
lines.push("Live tree plus this side-branch workflow. Nothing was deleted.");
lines.push("");

const strong = [];
const testOnly = [];
const mentionedOnly = [];

function mentionedElsewhere(abs) {
  const rel = relOf.get(abs);
  const base = path.basename(abs);
  for (const other of allFiles) {
    if (other === abs) continue;
    const text = readText(other);
    if (!text) continue;
    if (text.includes(rel) || text.includes(base)) return relOf.get(other);
  }
  return null;
}

for (const abs of allFiles) {
  if (!underCode(abs)) continue;
  if (isTest(abs) || isDeclaration(abs)) continue;
  const rel = relOf.get(abs);
  if (fromApp.has(abs)) continue;
  if (fromAll.has(abs)) {
    testOnly.push(rel);
    continue;
  }
  const where = mentionedElsewhere(abs);
  if (where) mentionedOnly.push(`${rel}  (named in ${where})`);
  else strong.push(`${rel}  (${fs.statSync(abs).size} bytes)`);
}

lines.push(`UNREACHABLE FILES: ${strong.length}`);
strong.sort().forEach((line) => lines.push(`DEAD: ${line}`));
lines.push("");
lines.push(`REACHED ONLY FROM TESTS: ${testOnly.length}`);
testOnly.sort().forEach((line) => lines.push(`TEST-ONLY: ${line}`));
lines.push("");
lines.push(`NAMED SOMEWHERE BUT NOT IMPORTED: ${mentionedOnly.length}`);
mentionedOnly.sort().forEach((line) => lines.push(`NAMED: ${line}`));
lines.push("");

const depNames = [
  ...Object.keys(packageJson.dependencies || {}),
  ...Object.keys(packageJson.devDependencies || {}),
];
const corpus = [];
for (const abs of allFiles) {
  const rel = relOf.get(abs);
  if (rel === "package.json" || rel === "package-lock.json") continue;
  const text = readText(abs);
  if (text) corpus.push(text);
}
const joined = corpus.join("\n");
const unusedDeps = [];
for (const name of depNames) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const used = new RegExp(`['"]${escaped}(?:/|['"])`).test(joined);
  if (!used) unusedDeps.push(name);
}
lines.push(`DEPENDENCIES NOT IMPORTED BY NAME: ${unusedDeps.length}`);
unusedDeps.sort().forEach((name) => lines.push(`DEP: ${name}`));
lines.push("");

lines.push("MARKERS");
const marker = /@deprecated|dead code|no longer used|unused code/i;
let markers = 0;
for (const abs of allFiles) {
  if (!underCode(abs)) continue;
  const text = readText(abs);
  if (!text) continue;
  const rows = text.split(/\r?\n/);
  rows.forEach((row, index) => {
    if (!marker.test(row)) return;
    markers += 1;
    if (markers <= 80) lines.push(`MARKER: ${relOf.get(abs)}:${index + 1}: ${row.trim().slice(0, 160)}`);
  });
}
if (markers === 0) lines.push("MARKER: none");
lines.push("");
lines.push(`APP SEEDS: ${new Set(appSeeds).size}`);
lines.push(`TEST SEEDS: ${testSeeds.length}`);
lines.push(`FILES READ INTO THE APP GRAPH: ${fromApp.size}`);

fs.writeFileSync(outPath, lines.join("\n") + "\n");
console.log(lines.slice(0, 40).join("\n"));

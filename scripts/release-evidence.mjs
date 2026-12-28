// Offline evidence review only. Never dispatch, fetch, deploy or restore.
// See scripts/release-evidence.md for the independent trust inputs required.
import { createHash } from "node:crypto";
import { createReadStream, lstatSync, readFileSync, readdirSync } from "node:fs";

const json = path => JSON.parse(readFileSync(path, "utf8"));
function requireCheck(condition, reason) {
  if (!condition) throw new Error(reason);
}

async function verifyFiles(root, pins) {
  requireCheck(pins && typeof pins === "object" && !Array.isArray(pins), "manifest");
  const remaining = new Map(Object.entries(pins));
  requireCheck(remaining.size && lstatSync(root).isDirectory(), root);
  async function visit(prefix) {
    for (const entry of readdirSync(root + "/" + prefix, { withFileTypes: true })) {
      const file = prefix + entry.name;
      if (entry.isDirectory()) {
        await visit(file + "/");
        continue;
      }
      requireCheck(entry.isFile() && remaining.has(file), root);
      const hash = createHash("sha256");
      for await (const chunk of createReadStream(root + "/" + file)) hash.update(chunk);
      requireCheck(hash.digest("hex") === remaining.get(file), root);
      remaining.delete(file);
    }
  }
  await visit("");
  requireCheck(!remaining.size, root);
}

// Read the checked-in inventory as data. Never execute the browser script.
function inventory() {
  const smoke = readFileSync(new URL("./route-smoke.mjs", import.meta.url), "utf8");
  const literal = name => smoke.split("const " + name + " = [")[1].split("];")[0];
  const routes = JSON.parse("[" + literal("ROUTES").trim().replace(/,$/, "") + "]");
  const views = literal("VIEWPORTS").trim().split("\n").map(line =>
    line.match(/^\s*\{ name: "([a-z]+)", width: \d+, height: \d+ \},?$/)?.[1]);
  requireCheck(views.includes("desktop") && views.includes("mobile") && views.every(Boolean), "views");
  requireCheck(routes.length && routes.every(path => typeof path === "string" && path.startsWith("/")), "routes");
  const keys = routes.flatMap(route => views.map(viewport => JSON.stringify([route, viewport])));
  requireCheck(keys.length === new Set(keys).size, "duplicate inventory");
  return keys;
}

function observations(rows, keys) {
  requireCheck(Array.isArray(rows) && rows.length === keys.length, "incomplete smoke");
  const values = new Map();
  for (const { route, viewport, ok } of rows) {
    const key = JSON.stringify([route, viewport]);
    requireCheck(keys.includes(key) && !values.has(key) && typeof ok === "boolean", "invalid smoke");
    values.set(key, ok);
  }
  return values;
}

async function review(mode) {
  requireCheck(["review", "rollback"].includes(mode), "mode");
  const expected = json("expected.json");
  const evidence = json("evidence.json");
  requireCheck(expected.ref === "refs/heads/grok/launch-20261007" && expected.worker === "custom-nation", "target");
  for (const key of ["ref", "worker", "sha", "previous"]) {
    requireCheck(typeof expected[key] === "string" && evidence[key] === expected[key], key);
  }
  requireCheck([expected.sha, expected.previous].every(x => /^[0-9a-f]{40}$/.test(x)), "commit");
  await verifyFiles("rollback", expected.pins.rollback);
  if (mode === "rollback") return { verified: "rollback files" };
  for (const key of ["tests", "types", "lint", "build", "schema", "registry"]) {
    requireCheck(evidence[key] === true, key);
  }
  await verifyFiles("candidate", expected.pins.candidate);
  const keys = inventory();
  const before = observations(evidence.before, keys);
  const after = observations(evidence.after, keys);
  const regressions = [], existing = [];
  for (const key of keys) {
    if (after.get(key)) continue;
    const [route, viewport] = JSON.parse(key);
    (before.get(key) ? regressions : existing).push({ route, viewport });
  }
  if (regressions.length) process.exitCode = 1;
  return { regressions, existing };
}

try {
  console.log(JSON.stringify(await review(process.argv[2])));
} catch {
  console.log(JSON.stringify({ error: "Incomplete or inconsistent offline evidence" }));
  process.exitCode = 1;
}

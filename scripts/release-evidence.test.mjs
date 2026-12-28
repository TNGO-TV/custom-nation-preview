import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const entry = fileURLToPath(new URL("./release-evidence.mjs", import.meta.url));
const digest = data => createHash("sha256").update(data).digest("hex");
const sha = "a".repeat(40);
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "synthetic-release-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const smoke = readFileSync(new URL("./route-smoke.mjs", import.meta.url), "utf8");
  const routes = smoke.match(/const ROUTES = \[([\s\S]*?)\];/)[1].match(/"[^"]+"/g).map(value => JSON.parse(value));
  const pages = routes.flatMap(route => ["desktop", "mobile"].map(viewport => ({ route, viewport, ok: true })));
  const pins = {};
  for (const dir of ["candidate", "rollback"]) {
    mkdirSync(join(cwd, dir, "public"), { recursive: true });
    writeFileSync(join(cwd, dir, "worker.js"), dir);
    writeFileSync(join(cwd, dir, "public", "fixture.png"), "media");
    pins[dir] = { "worker.js": digest(dir), "public/fixture.png": digest("media") };
  }
  const expected = { sha, worker: "custom-nation", ref: "refs/heads/grok/launch-20261007", pins, previous: "b".repeat(40) };
  const evidence = { sha, worker: expected.worker, ref: expected.ref, previous: expected.previous,
    tests: true, types: true, lint: true, build: true, schema: true, registry: true,
    before: pages, after: structuredClone(pages) };
  function check(mode = "review") {
    writeFileSync(join(cwd, "expected.json"), JSON.stringify(expected));
    writeFileSync(join(cwd, "evidence.json"), JSON.stringify(evidence));
    const result = spawnSync(process.execPath, [entry, mode], { cwd, encoding: "utf8", env: {} });
    assert.ok(result.stdout.trim(), result.stderr);
    return { code: result.status, ...JSON.parse(result.stdout) };
  }
  return { cwd, evidence, expected, check };
}

test("offline comparison catches a new mobile failure beside an existing desktop failure", t => {
  const { evidence, check } = fixture(t);
  evidence.before[0].ok = evidence.after[0].ok = false;
  assert.equal(check().code, 0);
  evidence.after[1].ok = false;
  const result = check();
  assert.equal(result.code, 1);
  assert.deepEqual(result.regressions, [{ route: "/", viewport: "mobile" }]);
  evidence.after.pop();
  assert.equal(check().code, 1);
  evidence.after.push(evidence.after[0]);
  assert.equal(check().code, 1);
});

test("offline review refuses wrong ref, identity, missing prerequisites or failed checks", t => {
  const { evidence, expected, check } = fixture(t);
  assert.equal(check().code, 0);
  for (const key of ["ref", "worker", "sha", "previous", "tests", "types", "lint", "schema", "build", "registry"]) {
    const value = evidence[key];
    evidence[key] = false;
    assert.equal(check().code, 1, key);
    evidence[key] = value;
  }
  expected.ref = evidence.ref = "refs/heads/other";
  assert.equal(check().code, 1);
});

test("offline review detects changed, missing or extra files and verifies rollback independently", t => {
  const { cwd, evidence, check } = fixture(t);
  assert.equal(check().code, 0);
  const media = join(cwd, "candidate", "public", "fixture.png");
  writeFileSync(media, "changed");
  assert.equal(check().code, 1);
  rmSync(media);
  assert.equal(check().code, 1);
  writeFileSync(media, "media");
  writeFileSync(join(cwd, "candidate", "worker.js"), "changed");
  assert.equal(check().code, 1);
  writeFileSync(join(cwd, "candidate", "worker.js"), "candidate");
  writeFileSync(join(cwd, "candidate", "extra"), "extra");
  assert.equal(check().code, 1);
  evidence.registry = false;
  assert.equal(check("rollback").code, 0);
  writeFileSync(join(cwd, "rollback", "worker.js"), "changed");
  assert.equal(check("rollback").code, 1);
});

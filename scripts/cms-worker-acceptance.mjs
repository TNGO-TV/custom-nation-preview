import { chromium } from "playwright";
/** Built Cloudflare HTTP acceptance. Local D1 + synthetic signed sessions only. */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:net";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { seal } from "./staff-access.mjs";

const root = process.cwd();
const dir = mkdtempSync(join(tmpdir(), "cn-cms-worker-"));
const wrangler = resolve("node_modules/wrangler/bin/wrangler.js");
const generated = JSON.parse(
  readFileSync(".output/server/wrangler.json", "utf8"),
);
const socket = createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const port = socket.address().port;
await new Promise((r) => socket.close(r));
const origin = `http://127.0.0.1:${port}`;
const secret = "synthetic-local-cms-acceptance-secret-only";
const email = "staff@example.test";
const buildDir = resolve(".output/server");
const configPath = join(buildDir, "cms-acceptance.wrangler.json");
const config = {
  ...generated,
  name: "cms-local-acceptance",
  account_id: undefined,
  vars: {
    CUSTOM_NATION_PUBLIC_ORIGIN: origin,
    CUSTOM_NATION_GOOGLE_CALLBACK_PATH: "/auth/callback",
    AUTH_SECRET: secret,
    CUSTOM_NATION_ADMIN_EMAILS: email,
  },
  d1_databases: [
    {
      binding: "DB",
      database_name: "cms-test",
      database_id: "00000000-0000-0000-0000-000000000002",
    },
  ],
};
writeFileSync(configPath, JSON.stringify(config));
const env = {
  ...process.env,
  WRANGLER_LOG_PATH: join(dir, "wrangler.log"),
  WRANGLER_SEND_METRICS: "false",
};
const persist = join(dir, "state");
let worker;
let output = "";
const results = [];
function builtHash(path = buildDir) {
  const files = readdirSync(path, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? builtFiles(join(path, e.name))
        : e.name.endsWith(".mjs")
          ? [join(path, e.name)]
          : [],
    )
    .sort();
  const hash = createHash("sha256");
  for (const f of files) hash.update(readFileSync(f));
  return hash.digest("hex");
}
function builtFiles(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? builtFiles(join(path, e.name))
      : e.name.endsWith(".mjs")
        ? [join(path, e.name)]
        : [],
  );
}
const buildHash = builtHash();
function sql(args) {
  const run = spawnSync(
    process.execPath,
    [
      wrangler,
      "d1",
      "execute",
      "cms-test",
      "--config",
      configPath,
      "--local",
      "--persist-to",
      persist,
      ...args,
    ],
    { cwd: root, env, encoding: "utf8", timeout: 30000 },
  );
  if (run.status !== 0)
    throw new Error(`Local D1 command failed: ${run.stderr}\n${run.stdout}`);
  return run.stdout;
}
async function start() {
  output = "";
  worker = spawn(
    process.execPath,
    [
      wrangler,
      "dev",
      "--config",
      configPath,
      "--local",
      "--ip",
      "127.0.0.1",
      "--port",
      String(port),
      "--persist-to",
      persist,
    ],
    { cwd: root, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  worker.stdout.on("data", (c) => {
    output += c;
  });
  worker.stderr.on("data", (c) => {
    output += c;
  });
  for (let i = 0; i < 150; i++) {
    if (worker.exitCode !== null) throw new Error(`Worker failed: ${output}`);
    try {
      const r = await fetch(`${origin}/auth/staff`);
      if (r.status === 503 || r.ok) return;
    } catch {
      /* Wait for the local listener. */
    }
    await delay(100);
  }
  throw new Error(`Local Worker did not start: ${output}`);
}
async function stop() {
  if (!worker || worker.exitCode !== null) return;
  const exited = once(worker, "exit");
  worker.kill("SIGTERM");
  await exited;
  worker = undefined;
}
function cookie(overrides = {}) {
  return (
    "cn_staff_session=" +
    seal(
      {
        sub: "synthetic-staff",
        email,
        name: "Synthetic Staff",
        exp: Math.floor(Date.now() / 1000) + 3600,
        ...overrides,
      },
      "staff",
      secret,
    )
  );
}
async function get(path, staff = false) {
  return fetch(origin + path, {
    headers: staff ? { cookie: cookie() } : undefined,
    redirect: "manual",
  });
}
async function post(
  payload,
  { staff = true, requestOrigin = origin, headers = {} } = {},
) {
  return fetch(origin + "/api/content", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(staff ? { cookie: cookie() } : {}),
      ...(requestOrigin ? { origin: requestOrigin } : {}),
      ...headers,
    },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}
async function expect(response, status) {
  assert.equal(response.status, status, await response.clone().text());
  return response.json();
}
async function check(name, fn) {
  await fn();
  results.push(name);
  console.log(`PASS ${name}`);
}
const draft = {
  slug: "synthetic-worker-article",
  name: "Synthetic draft sentinel",
  description: "Isolated test",
  body: "Draft privacy sentinel 54321",
  publishedAt: "2026-09-15",
  image: "https://example.test/image.png",
};
const save = {
  action: "save",
  kind: "article",
  slug: draft.slug,
  revision: 0,
  content: draft,
};
try {
  sql(["--file", resolve("migrations/cms/0001_editorial.sql")]);
  await start();
  await check(
    "anonymous staff/operations/private paths denied; public projection readable",
    async () => {
      assert.equal((await get("/operations")).status, 303);
      assert.equal((await get("/api/content")).status, 401);
      assert.equal((await get("/api/staff/session")).status, 401);
      assert.equal((await get("/.local-data/cms-ledger.json")).status, 404);
      assert.equal((await get("/api/public/content")).status, 200);
      assert.equal((await get("/api/public/other")).status, 401);
    },
  );
  await check(
    "real signed staff identity; expired/non-allowlisted sessions rejected",
    async () => {
      assert.equal(
        (await expect(await get("/api/staff/session", true), 200)).user.email,
        email,
      );
      for (const c of [
        cookie({ email: "denied@example.test" }),
        cookie({ exp: 1 }),
        cookie() + "tampered",
      ]) {
        assert.equal(
          (await fetch(origin + "/api/content", { headers: { cookie: c } }))
            .status,
          401,
        );
      }
    },
  );
  await check(
    "anonymous, missing-origin, cross-origin writes and malformed payloads rejected",
    async () => {
      await expect(await post(save, { staff: false }), 401);
      await expect(await post(save, { requestOrigin: null }), 403);
      await expect(
        await post(save, { requestOrigin: `http://127.0.0.1:${port + 1}` }),
        403,
      );
      await expect(await post("{bad json"), 400);
      await expect(
        await post({
          ...save,
          content: { ...draft, unexpectedSecret: "not allowed" },
        }),
        400,
      );
      await expect(await post({ ...save, kind: "configurator-option" }), 400);
      await expect(await post("x".repeat(128 * 1024 + 1)), 413);
      await expect(
        await post(save, { headers: { "content-type": "text/plain" } }),
        415,
      );
    },
  );
  await check(
    "authorised save is private and uses the existing response contract",
    async () => {
      assert.deepEqual(await expect(await post(save), 200), {
        ok: true,
        revision: 1,
      });
      const response = await get("/api/public/content");
      assert.match(response.headers.get("cache-control"), /no-store/);
      const text = await response.text();
      assert.doesNotMatch(
        text,
        /54321|Synthetic draft sentinel|staff@example.test|draft_json|updated_by|AUTH_SECRET/,
      );
      const ws = await expect(await get("/api/content", true), 200);
      const record = ws.records.find((r) => r.slug === draft.slug);
      assert.equal(record.hasDraft, true);
      assert.equal(record.visible, false);
    },
  );
  await stop();
  await start();
  await check(
    "restart reopens the saved draft with revision and staff attribution",
    async () => {
      const ws = await expect(await get("/api/content", true), 200);
      const record = ws.records.find((r) => r.slug === draft.slug);
      assert.equal(record.draft.body, draft.body);
      assert.equal(record.revision, 1);
      assert.equal(record.updatedBy, email);
    },
  );
  await check(
    "publish is visible without rebuild; newer drafts remain private",
    async () => {
      await expect(
        await post({
          action: "publish",
          kind: "article",
          slug: draft.slug,
          revision: 1,
        }),
        200,
      );
      let pub = await expect(await get("/api/public/content"), 200);
      assert.equal(
        pub.articles.find((r) => r.slug === draft.slug).body,
        draft.body,
      );
      await expect(
        await post({
          ...save,
          revision: 2,
          content: { ...draft, body: "Next private sentinel 99999" },
        }),
        200,
      );
      pub = await expect(await get("/api/public/content"), 200);
      assert.equal(
        pub.articles.find((r) => r.slug === draft.slug).body,
        draft.body,
      );
      assert.equal(builtHash(), buildHash);
    },
  );
  await check(
    "public route server-function transport reads the same published snapshot",
    async () => {
      const bundle = readFileSync(join(buildDir, "_ssr", "ssr.mjs"), "utf8");
      const id = bundle.match(
        /"([a-f0-9]+)":\s*\{\s*functionName: "loadPublishedContent_createServerFn_handler"/,
      )?.[1];
      assert.ok(id, "Built public server function must be registered");
      const response = await fetch(origin + "/_serverFn/" + id, {
        headers: {
          Origin: origin,
          "Sec-Fetch-Site": "same-origin",
          "x-tsr-serverFn": "true",
        },
      });
      assert.equal(response.status, 200, await response.clone().text());
      const content = await response.text();
      assert.match(content, /Draft privacy sentinel 54321/);
      assert.doesNotMatch(
        content,
        /Next private sentinel 99999|staff@example.test|updated_by|draft_json|AUTH_SECRET/,
      );
    },
  );
  await check(
    "simultaneous HTTP edits return one success and one conflict",
    async () => {
      const responses = await Promise.all([
        post({ ...save, revision: 3 }),
        post({ ...save, revision: 3 }),
      ]);
      assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    },
  );
  await check(
    "unpublish removes content while retaining the staff draft",
    async () => {
      await expect(
        await post({
          action: "unpublish",
          kind: "article",
          slug: draft.slug,
          revision: 4,
        }),
        200,
      );
      const pub = await expect(await get("/api/public/content"), 200);
      assert.equal(
        pub.articles.some((r) => r.slug === draft.slug),
        false,
      );
      const ws = await expect(await get("/api/content", true), 200);
      assert.equal(
        ws.records.find((r) => r.slug === draft.slug).visible,
        false,
      );
    },
  );
  await check(
    "unpublished source-backed home and brand never reveal seed fallback",
    async () => {
      const ws = await expect(await get("/api/content", true), 200);
      for (const record of [
        ws.records.find((r) => r.kind === "page" && r.slug === "home"),
        ws.records.find((r) => r.kind === "brand"),
      ]) {
        await expect(
          await post({
            action: "save",
            kind: record.kind,
            slug: record.slug,
            revision: 0,
            content: record.draft,
          }),
          200,
        );
        await expect(
          await post({
            action: "unpublish",
            kind: record.kind,
            slug: record.slug,
            revision: 1,
          }),
          200,
        );
        const pub = await expect(await get("/api/public/content"), 200);
        if (record.kind === "page") assert.equal(pub.homepage, null);
        else {
          assert.equal(
            pub.brands.some((b) => b.slug === record.slug),
            false,
          );
          assert.equal(
            pub.collection.some((c) => c.brandSlug === record.slug),
            false,
          );
        }
      }
    },
  );
  await check(
    "staff can edit informational collection and USA page; unconnected APIs fail explicitly",
    async () => {
      const ws = await expect(await get("/api/content", true), 200);
      for (const record of [
        ws.records.find((r) => r.kind === "collection"),
        ws.records.find((r) => r.kind === "page" && r.slug === "usa"),
      ]) {
        await expect(
          await post({
            action: "save",
            kind: record.kind,
            slug: record.slug,
            revision: record.revision,
            content: record.draft,
          }),
          200,
        );
      }
      assert.equal((await get("/api/workspace", true)).status, 503);
      assert.equal((await get("/api/quickbooks/connect", true)).status, 503);
    },
  );
  await stop();
  await start();
  await check(
    "unpublication persists across another Worker restart",
    async () => {
      const pub = await expect(await get("/api/public/content"), 200);
      assert.equal(pub.homepage, null);
      assert.equal(
        pub.articles.some((r) => r.slug === draft.slug),
        false,
      );
      assert.equal(builtHash(), buildHash);
    },
  );
  await check(
    "built Operations browser opens real staff editor and completes save/publish/unpublish",
    async () => {
      const browser = await chromium.launch({
        headless: true,
        args: ["--disable-dev-shm-usage"],
      });
      try {
        const context = await browser.newContext();
        await context.addCookies([
          {
            name: "cn_staff_session",
            value: cookie().slice("cn_staff_session=".length),
            url: origin,
          },
        ]);
        const page = await context.newPage();
        const pageErrors = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));
        const response = await page.goto(origin + "/operations");
        assert.equal(response.status(), 200);
        await page.locator(".cms-records").waitFor();
        assert.match(
          await page.locator(".sidebar-profile").innerText(),
          /staff@example.test/,
        );
        async function openArticle() {
          await page.getByRole("tab", { name: "News", exact: true }).click();
          await page
            .getByRole("button", { name: /Synthetic draft sentinel/ })
            .click();
        }
        async function submit(action, label) {
          const result = page.waitForResponse(
            (r) =>
              r.url().endsWith("/api/content") &&
              r.request().method() === "POST" &&
              r.request().postDataJSON().action === action,
          );
          await page
            .getByRole("dialog")
            .getByRole("button", { name: label, exact: true })
            .click();
          assert.equal((await result).status(), 200);
        }
        await openArticle();
        await page
          .getByRole("dialog")
          .getByLabel(/^Article/)
          .fill("Browser synthetic draft sentinel");
        await submit("save", "Save draft");
        await page
          .getByRole("dialog")
          .getByText("Draft saved. The published page has not changed.", {
            exact: true,
          })
          .waitFor();
        await page.reload();
        await page.locator(".cms-records").waitFor();
        await openArticle();
        assert.equal(
          await page
            .getByRole("dialog")
            .getByLabel(/^Article/)
            .inputValue(),
          "Browser synthetic draft sentinel",
        );
        await submit("publish", "Publish");
        const pub = await expect(await get("/api/public/content"), 200);
        assert.equal(
          pub.articles.find((r) => r.slug === draft.slug).body,
          "Browser synthetic draft sentinel",
        );
        page.on("dialog", (dialog) => dialog.accept());
        await submit("unpublish", "Unpublish");
        assert.equal(
          (await expect(await get("/api/public/content"), 200)).articles.some(
            (r) => r.slug === draft.slug,
          ),
          false,
        );
        await page
          .getByRole("dialog")
          .getByRole("button", { name: /Done/ })
          .click();
        await page
          .getByRole("button", { name: "Quote requests", exact: true })
          .first()
          .click();
        assert.match(
          await page.locator(".settings-panel").innerText(),
          /not connected/,
        );
        assert.deepEqual(pageErrors, []);
      } finally {
        await browser.close();
      }
    },
  );
  await stop();
  await check(
    "each successful mutation has an audit event; failed writes have none",
    async () => {
      const out = JSON.parse(
        sql([
          "--command",
          "SELECT (SELECT count(*) FROM cn_editorial_events) AS events, (SELECT sum(revision) FROM cn_editorial_records) AS revisions",
          "--json",
        ]),
      );
      assert.equal(out[0].results[0].events, out[0].results[0].revisions);
    },
  );
  sql(["--command", "DROP TABLE cn_editorial_records"]);
  await start();
  await check(
    "D1 failure returns 503 rather than resurrecting unpublished content",
    async () => {
      await expect(await get("/api/public/content"), 503);
      await expect(await get("/api/content", true), 503);
    },
  );
  const receipt = {
    runtime: "Built Nitro cloudflare_module under local Wrangler/workerd",
    buildHash,
    checks: results,
    passed: results.length,
    productionWrites: 0,
    comingSoonFlagChanged: false,
    at: new Date().toISOString(),
  };
  if (process.env.CMS_ACCEPTANCE_RECEIPT)
    writeFileSync(
      process.env.CMS_ACCEPTANCE_RECEIPT,
      JSON.stringify(receipt, null, 2) + "\n",
    );
  console.log(JSON.stringify(receipt));
} catch (error) {
  console.error(output);
  throw error;
} finally {
  await stop();
  rmSync(configPath, { force: true });
  rmSync(dir, { recursive: true, force: true });
}

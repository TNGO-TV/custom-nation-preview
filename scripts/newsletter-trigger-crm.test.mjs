import { describe, test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { workspaceD1 } from "./d1-sqlite.mjs";
import { ensureNewsletterTable, handleNewsletterApi } from "../server/newsletter-api.ts";
import {
  buildTriggerNewsletterSubmission,
  forwardNewsletterToTriggerCrm,
  resolveTriggerCrmIntakeConfig,
} from "../server/trigger-crm-intake.ts";

const ORIGIN = "https://customnation.co.za";
const SECRET_TOKEN = "intake-secret-token-do-not-log-987654";
const USER_EMAIL = "Shooter.Private@Example.com";

beforeEach(() => {
  workerEnv.AUTH_SECRET = "newsletter-trigger-crm-test-secret-".repeat(2);
});

function newsletterReq(body, ip = "203.0.113.40") {
  return new Request(`${ORIGIN}/api/newsletter`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "cf-connecting-ip": ip,
    },
    body: JSON.stringify(body),
  });
}

function captureConsole() {
  const logs = [];
  const origWarn = console.warn;
  const origError = console.error;
  const origLog = console.log;
  console.warn = (...args) => logs.push(args.map(String).join(" "));
  console.error = (...args) => logs.push(args.map(String).join(" "));
  console.log = (...args) => logs.push(args.map(String).join(" "));
  return {
    logs,
    restore() {
      console.warn = origWarn;
      console.error = origError;
      console.log = origLog;
    },
  };
}

describe("Custom Nation newsletter -> Trigger CRM intake", () => {
  test("cleanly no-ops when TANK_URL or token env vars are unset", async () => {
    const db = await workspaceD1();
    let fetchCalls = 0;
    const fetcher = async () => {
      fetchCalls += 1;
      return new Response("{}", { status: 200 });
    };

    assert.equal(resolveTriggerCrmIntakeConfig({}), null);
    assert.equal(resolveTriggerCrmIntakeConfig({ TANK_URL: "https://tank.tervory.com" }), null);
    assert.equal(
      resolveTriggerCrmIntakeConfig({ TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN }),
      null,
    );
    assert.equal(
      resolveTriggerCrmIntakeConfig({
        TANK_URL: "http://insecure.example.com",
        TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
      }),
      null,
    );

    const direct = await forwardNewsletterToTriggerCrm(
      { email: USER_EMAIL, name: "Alex Shooter" },
      { env: {}, fetcher },
    );
    assert.deepEqual(direct, { forwarded: false, reason: "unconfigured" });
    assert.equal(fetchCalls, 0);

    const res = await handleNewsletterApi(
      newsletterReq({ email: USER_EMAIL, name: "Alex Shooter" }, "203.0.113.41"),
      db,
      {},
      { fetcher },
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(fetchCalls, 0);
  });

  test("public requests never forward, while the isolated adapter keeps its strict Submission payload", async () => {
    const db = await workspaceD1();
    const calls = [];
    const fetcher = async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(
        JSON.stringify({ subscribed: true, kind: "newsletter", slug: "customnation-newsletter" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const env = {
      TANK_URL: "https://tank.tervory.com/",
      TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
    };

    const res = await handleNewsletterApi(
      newsletterReq({ email: USER_EMAIL, name: "Alex Van Der Merwe" }, "203.0.113.42"),
      db,
      env,
      { fetcher },
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(calls.length, 0);
    await forwardNewsletterToTriggerCrm({ email: USER_EMAIL, name: "Alex Van Der Merwe", ref: "custom-nation" }, { env, fetcher });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://tank.tervory.com/v1/trigger/crm/intake/customnation-newsletter");
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers.authorization, `Bearer ${SECRET_TOKEN}`);
    assert.equal(calls[0].init.headers["content-type"], "application/json");

    // Tank's trigger_crm_intake.Submission uses ConfigDict(extra="forbid").
    const payload = JSON.parse(String(calls[0].init.body));
    assert.deepEqual(payload, {
      email: "shooter.private@example.com",
      first_name: "Alex",
      last_name: "Van Der Merwe",
      ref: "custom-nation",
    });

    // Duplicate signup does not re-forward.
    const dup = await handleNewsletterApi(
      newsletterReq({ email: USER_EMAIL }, "203.0.113.42"),
      db,
      env,
      { fetcher },
    );
    assert.equal(dup.status, 200);
    assert.deepEqual(await dup.json(), { ok: true });
    assert.equal(calls.length, 1);
  });

  test("supports custom TRIGGER_CRM_INTAKE_FORM_ID override", async () => {
    let seenUrl = "";
    const result = await forwardNewsletterToTriggerCrm(
      { email: USER_EMAIL, name: "Solo", ref: "custom-nation" },
      {
        env: {
          TANK_URL: "https://tank.tervory.com",
          TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
          TRIGGER_CRM_INTAKE_FORM_ID: "cn-launch-list",
        },
        fetcher: async (url) => {
          seenUrl = String(url);
          return new Response(JSON.stringify({ subscribed: true, kind: "newsletter" }), { status: 200 });
        },
      },
    );
    assert.deepEqual(result, { forwarded: true, status: 200 });
    assert.equal(seenUrl, "https://tank.tervory.com/v1/trigger/crm/intake/cn-launch-list");
    assert.deepEqual(buildTriggerNewsletterSubmission({ email: USER_EMAIL, name: "Solo" }), {
      email: "shooter.private@example.com",
      first_name: "Solo",
      ref: "custom-nation",
    });
  });

  test("fails open on 5xx and never logs email, name, or bearer token", async () => {
    const db = await workspaceD1();
    const cap = captureConsole();
    try {
      const res = await handleNewsletterApi(
        newsletterReq({ email: USER_EMAIL, name: "Secret Person" }, "203.0.113.43"), db, {},
      );
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { ok: true });
      const direct = await forwardNewsletterToTriggerCrm(
        { email: USER_EMAIL, name: "Secret Person" },
        { env: {
          TANK_URL: "https://tank.tervory.com",
          TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
        },
          fetcher: async () =>
            new Response(`upstream failed for ${USER_EMAIL} token ${SECRET_TOKEN}`, { status: 503 }),
        },
      );
      assert.equal(direct.forwarded, false);
      const combined = cap.logs.join("\n").toLowerCase();
      assert.ok(combined.includes("http 503"));
      assert.equal(combined.includes("shooter.private@example.com"), false);
      assert.equal(combined.includes("secret person"), false);
      assert.equal(combined.includes(SECRET_TOKEN.toLowerCase()), false);
    } finally {
      cap.restore();
    }
  });

  test("fails open on timeout and never logs email or bearer token", async () => {
    const db = await workspaceD1();
    const cap = captureConsole();
    try {
      const res = await handleNewsletterApi(
        newsletterReq({ email: USER_EMAIL, name: "Timeout User" }, "203.0.113.44"), db, {},
      );
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { ok: true });
      const direct = await forwardNewsletterToTriggerCrm(
        { email: USER_EMAIL, name: "Timeout User" },
        { env: {
          TANK_URL: "https://tank.tervory.com",
          TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
        },
          timeoutMs: 25,
          fetcher: (_url, init) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener("abort", () => {
                const err = new Error(`aborted ${USER_EMAIL} ${SECRET_TOKEN}`);
                err.name = "AbortError";
                reject(err);
              });
            }),
        },
      );
      assert.equal(direct.forwarded, false);
      const combined = cap.logs.join("\n").toLowerCase();
      assert.ok(combined.includes("timed out"));
      assert.equal(combined.includes("shooter.private@example.com"), false);
      assert.equal(combined.includes("timeout user"), false);
      assert.equal(combined.includes(SECRET_TOKEN.toLowerCase()), false);
    } finally {
      cap.restore();
    }
  });
});

const LOCAL_EMAIL = "reader@example.invalid";
const configured = {
  TANK_URL: "https://intake.invalid",
  TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
  TRIGGER_CRM_INTAKE_TOKEN: SECRET_TOKEN,
};

for (const [label, stored, withdrawn] of [
  ["normalized", LOCAL_EMAIL, "2025-02-01"],
  ["mixed case", "Reader@Example.invalid", "2025-02-01"],
  ["legacy padding", " \tReader@Example.invalid ", "2025-02-01"],
  ["unknown withdrawal time", LOCAL_EMAIL, ""],
  ["existing request", LOCAL_EMAIL, null],
]) {
  test("public repeats preserve every field: " + label, async () => {
    const db = await workspaceD1();
    await ensureNewsletterTable(db);
    await db.prepare("INSERT INTO cn_newsletter_signups VALUES (?, 'original', 'legacy', 't1', 't2', ?)")
      .bind(stored, withdrawn).run();
    const rows = () => db.raw.prepare("SELECT * FROM cn_newsletter_signups").all();
    const original = rows();
    const calls = [];
    const submit = email => handleNewsletterApi(
      newsletterReq({ email, name: "new", confirmed: true, unsubscribed_at: null, source: "other" }),
      db, configured, { fetcher: async () => { calls.push("crm"); return Response.json({}); } },
    );
    const responses = await Promise.all([submit(LOCAL_EMAIL), submit(" Reader@Example.INVALID ")]);
    responses.push(await submit(LOCAL_EMAIL));
    for (const response of responses) {
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true });
    }
    assert.deepEqual(rows(), original);
    assert.deepEqual(calls, []);
  });
}

test("concurrent new intake, withdrawal and stale request remain local with configured adapters", async () => {
  const db = await workspaceD1();
  let attempts = 0;
  const prior = workerEnv.EMAIL;
  workerEnv.EMAIL = { send: async () => { attempts++; } };
  try {
    const submit = () => handleNewsletterApi(newsletterReq({ email: LOCAL_EMAIL }), db, configured, {
      fetcher: async () => { attempts++; return new Response("", { status: 503 }); },
    });
    for (const response of await Promise.all([submit(), submit(), submit()])) {
      assert.deepEqual(await response.json(), { ok: true });
    }
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_newsletter_signups").get().n, 1);
    db.raw.exec("UPDATE cn_newsletter_signups SET unsubscribed_at='withdrawn'");
    assert.deepEqual(await (await submit()).json(), { ok: true });
    assert.equal(db.raw.prepare("SELECT unsubscribed_at FROM cn_newsletter_signups").get().unsubscribed_at, "withdrawn");
    assert.equal(attempts, 0);
    assert.deepEqual(db.raw.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name LIKE 'cn_newsletter_%'").all().map(row => row.name), ["cn_newsletter_signups"]);
  } finally {
    workerEnv.EMAIL = prior;
  }
});

test("missing database cannot claim receipt", async () => {
  const response = await handleNewsletterApi(newsletterReq({ email: LOCAL_EMAIL }), undefined, configured);
  assert.equal(response.status, 503);
  assert.notEqual((await response.json()).ok, true);
});

test("only string identities can be submitted", async () => {
  const db = await workspaceD1();
  const response = await handleNewsletterApi(newsletterReq({ email: [LOCAL_EMAIL] }), db, configured);
  assert.equal(response.status, 400);
});

function streamedRequest(chunks, { length, signal, stall } = {}) {
  let pulls = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      const bytes = chunks[pulls++];
      if (bytes) controller.enqueue(bytes);
      else if (!stall) controller.close();
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  const request = new Request(ORIGIN + "/api/newsletter", {
    method: "POST", duplex: "half", body, signal,
    headers: length === undefined ? {} : { "content-length": String(length) },
  });
  return { request, stats: () => ({ pulls, cancelled, locked: request.body.locked }) };
}

const utf8 = text => new TextEncoder().encode(text);

test("oversized newsletter requests stop before the next chunk, audit or identity write", async () => {
  const db = await workspaceD1();
  const initial = db.raw.prepare("SELECT total_changes() n").get().n;
  for (const length of [undefined, 1, 8192]) {
    const stream = streamedRequest([utf8(" ".repeat(4096)), utf8(" "), utf8("{}")], { length });
    const response = await handleNewsletterApi(stream.request, db, configured);
    assert.equal(response.status, 413);
    assert.deepEqual(stream.stats(), { pulls: length === 8192 ? 0 : 2, cancelled: true, locked: false });
  }
  assert.equal(db.raw.prepare("SELECT total_changes() n").get().n, initial);
});

test("newsletter input bounds count bytes and preserve split UTF-8 at the exact limit", async () => {
  const db = await workspaceD1();
  const value = JSON.stringify({ email: "reader@example.invalid", name: "Zoë" });
  const bytes = utf8(value + " ".repeat(4096 - utf8(value).length));
  const split = bytes.indexOf(0xc3) + 1;
  const over = streamedRequest([bytes, utf8(" ")]);
  assert.equal((await handleNewsletterApi(over.request, db, configured)).status, 413);
  const exact = streamedRequest([bytes.slice(0, split), bytes.slice(split)]);
  assert.equal((await handleNewsletterApi(exact.request, db, configured)).status, 200);
  assert.equal(exact.stats().locked, false);
  assert.equal(db.raw.prepare("SELECT name FROM cn_newsletter_signups").get().name, "Zoë");
});

test("newsletter disconnect and deadline release stalled streams without database access", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = { prepare() { assert.fail("unexpected database access"); } };
  for (const abort of [true, false]) {
    const controller = new AbortController();
    const stream = streamedRequest([], { signal: controller.signal, stall: true });
    const pending = handleNewsletterApi(stream.request, db, configured);
    await new Promise(resolve => setImmediate(resolve));
    if (abort) controller.abort();
    else t.mock.timers.tick(10_000);
    const result = await Promise.race([pending, new Promise(resolve => setImmediate(() => resolve(null)))]);
    assert.equal(result?.status, 408);
    assert.deepEqual(stream.stats(), { pulls: 1, cancelled: true, locked: false });
  }
});

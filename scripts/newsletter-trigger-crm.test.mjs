import { describe, test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { workspaceD1 } from "./d1-sqlite.mjs";
import { handleNewsletterApi } from "../server/newsletter-api.ts";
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
    assert.deepEqual(await res.json(), { ok: true, existing: false });
    assert.equal(fetchCalls, 0);
  });

  test("forwards validated new signup to Tank Trigger CRM newsletter intake with strict Submission payload", async () => {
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
    assert.deepEqual(await res.json(), { ok: true, existing: false });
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
    assert.deepEqual(await dup.json(), { ok: true, existing: true });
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
        newsletterReq({ email: USER_EMAIL, name: "Secret Person" }, "203.0.113.43"),
        db,
        {
          TANK_URL: "https://tank.tervory.com",
          TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
        },
        {
          fetcher: async () =>
            new Response(`upstream failed for ${USER_EMAIL} token ${SECRET_TOKEN}`, { status: 503 }),
        },
      );
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { ok: true, existing: false });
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
        newsletterReq({ email: USER_EMAIL, name: "Timeout User" }, "203.0.113.44"),
        db,
        {
          TANK_URL: "https://tank.tervory.com",
          TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: SECRET_TOKEN,
        },
        {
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
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { ok: true, existing: false });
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

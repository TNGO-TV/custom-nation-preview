import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { accessResponse } from "./staff-access.mjs";
import { workspaceD1, workspaceSnapshot } from "./d1-sqlite.mjs";
import { handleClientAuthApi } from "../server/client-auth-api.ts";
import { handleClientPortalApi } from "../server/client-portal-api.ts";
import { handleQuoteApi } from "../server/quote-api.ts";
import { mutateWorkspace, readStaffWorkspace } from "../server/workspace-store.ts";
import { commitWorkspace } from "../server/workspace-row.ts";
import { handleNewsletterApi } from "../server/newsletter-api.ts";
import { handleLandedCostApi } from "../server/landed-cost-api.ts";
import { handlePricesApi } from "../server/prices-api.ts";
import { handleUsaPricesApi } from "../server/usa-prices-api.ts";
import { handleGoCustomPricesApi } from "../server/go-custom-api.ts";
import { resetPriceTablesForTests } from "../server/catalogue-prices.ts";
import { postQuotesSlack, slackEscape, slackQuotesConfigured } from "../server/slack.ts";

const ORIGIN = "https://customnation.co.za";
const SECRET = "client-auth-test-secret-".repeat(3);
const env = {
  AUTH_SECRET: SECRET,
  CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN,
  CUSTOM_NATION_ADMIN_EMAILS: "editor@example.com",
};
const staff = { name: "Editor", email: "editor@example.com" };
const client = {
  fullName: "Jane Client",
  email: "Jane.Client@Example.com",
  phone: "082 000 0000",
  city: "Cape Town",
  consent: true,
};

/** Every email the Worker tries to send, captured instead of calling Hostinger. */
let outbox = [];
let waOutbox = [];
let mailUp = true;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  if (String(url).startsWith("https://api.mail.hostinger.com/")) {
    if (!mailUp) return new Response(JSON.stringify({ error: "down" }), { status: 503 });
    outbox.push(JSON.parse(String(init.body || "{}")));
    return new Response(null, { status: 204 });
  }
  if (String(url).startsWith("https://challenges.cloudflare.com/turnstile/")) {
    const form = init.body;
    return Response.json({ success: form.get("response") === "human-token" && form.get("secret") === "ts-secret" });
  }
  if (String(url).startsWith("https://graph.facebook.com/")) {
    const message = JSON.parse(String(init.body || "{}"));
    if (message.to === "27829999999") return new Response(JSON.stringify({ error: { code: 131026 } }), { status: 400 });
    waOutbox.push(message);
    return Response.json({ messages: [{ id: "wamid.test" }] });
  }
  throw new Error(`Unexpected network call in test: ${url}`);
};
after(() => {
  globalThis.fetch = realFetch;
});

function configureWorker({ mail = true } = {}) {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
  Object.assign(workerEnv, { AUTH_SECRET: SECRET });
  if (mail) Object.assign(workerEnv, { HOSTINGER_AGENTIC_EMAIL_API_KEY: "test-token", HOSTINGER_MAILBOX_RESOURCE_ID: "mailbox-1" });
}

let ipCounter = 0;
function req(path, { method = "GET", body, cookie, origin, ip } = {}) {
  const headers = { "cf-connecting-ip": ip || `198.51.100.${(ipCounter++ % 200) + 1}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (origin) headers.origin = origin;
  if (cookie) headers.cookie = cookie;
  return new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

const cookiePair = (response) => (response.headers.get("set-cookie") || "").split(";", 1)[0];
const codeFor = (email) => {
  const mail = [...outbox].reverse().find((item) => item.to.includes(email.toLowerCase()) && /code/i.test(item.subject));
  return mail?.subject.match(/(\d{6})/)?.[1] || "";
};

async function signUp(db, details = client) {
  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: details }));
  assert.equal(registered.status, 200, await registered.clone().text());
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: details.email, code: codeFor(details.email) } }),
  );
  assert.equal(verified.status, 200, await verified.clone().text());
  return { cookie: cookiePair(verified), user: (await verified.json()).user };
}

describe("client sign-in, portal and workspace safety", { concurrency: false }, () => {
  beforeEach(() => {
    outbox = [];
    waOutbox = [];
    mailUp = true;
    configureWorker();
  });

  test("the access gate opens only client, newsletter and auth routes", async () => {
    assert.equal(await accessResponse(req("/api/auth/me"), { env }), null);
    for (const path of ["/api/auth/register", "/api/auth/code", "/api/auth/verify", "/api/auth/sign-out", "/api/auth/whatsapp/send", "/api/auth/whatsapp/verify", "/api/newsletter", "/api/client/messages"]) {
      assert.equal(await accessResponse(req(path, { method: "POST", origin: ORIGIN }), { env }), null, path);
      const cross = await accessResponse(req(path, { method: "POST", origin: "https://attacker.example" }), { env });
      assert.equal(cross.status, 403, path);
    }
    assert.equal(await accessResponse(req("/api/client/portal"), { env }), null);
    // Health endpoints are staff-only now: they disclose integration details.
    assert.equal((await accessResponse(req("/api/prices"), { env })).status, 401);
    assert.equal((await accessResponse(req("/api/content", { method: "POST", origin: ORIGIN }), { env })).status, 401);
    const middleware = await readFile(new URL("../server/middleware/custom-nation-access.ts", import.meta.url), "utf8");
    assert.match(middleware, /handleClientPortalApi\(env\.DB, request, path\)/);
  });

  test("register emails a code, never returns it, and verify signs the client in", async () => {
    const db = await workspaceD1();
    const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    assert.equal(registered.status, 200);
    const body = await registered.json();
    assert.equal(body.ok, true);
    assert.equal(body.previewCode, undefined);
    assert.match(body.sentTo, /^ja•+@example\.com$/);
    const code = codeFor(client.email);
    assert.match(code, /^\d{6}$/);
    assert.equal(JSON.stringify(body).includes(code), false);
    // Nothing is written to the client list until the email owner enters the code.
    assert.equal(workspaceSnapshot(db).clients.length, 0);
    const stored = db.raw.prepare("SELECT * FROM cn_client_codes").all();
    assert.equal(stored.length, 1);
    assert.equal(JSON.stringify(stored).includes(code), false);

    const wrong = await handleClientAuthApi(db, req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: client.email, code: "000000" } }));
    assert.equal(wrong.status, 400);

    const verified = await handleClientAuthApi(db, req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: client.email, code } }));
    assert.equal(verified.status, 200);
    const session = await verified.json();
    assert.equal(session.user.verified, true);
    assert.equal(session.user.email, "jane.client@example.com");
    assert.equal(session.user.phone, "27820000000");
    assert.match(verified.headers.get("set-cookie"), /^cn_session=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure$/);
    const token = cookiePair(verified).slice("cn_session=".length);
    const sessions = db.raw.prepare("SELECT * FROM cn_client_sessions").all();
    assert.equal(sessions.length, 1);
    assert.notEqual(sessions[0].token_hash, token);
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_client_codes").get().n, 0);
    const state = workspaceSnapshot(db);
    assert.equal(state.clients[0].email_verified, true);
    assert.equal(state.sessions, undefined);
    assert.equal(state.otps, undefined);
    // Staff were told about the new client.
    assert.ok(outbox.some((mail) => mail.subject.includes("New client registered")));

    const me = await handleClientAuthApi(db, req("/api/auth/me", { cookie: cookiePair(verified) }));
    assert.deepEqual(await me.json(), { user: session.user });

    const out = await handleClientAuthApi(db, req("/api/auth/sign-out", { method: "POST", origin: ORIGIN, cookie: cookiePair(verified) }));
    assert.match(out.headers.get("set-cookie"), /Max-Age=0/);
    const gone = await handleClientAuthApi(db, req("/api/auth/me", { cookie: cookiePair(verified) }));
    assert.deepEqual(await gone.json(), { user: null });
  });

  test("one verification grants exactly one session even for simultaneous submissions", async () => {
    const db = await workspaceD1();
    const post = (path, body) => handleClientAuthApi(db, req(path, { method: "POST", origin: ORIGIN, body }));
    assert.equal((await post("/api/auth/register", client)).status, 200);
    const verify = () => post("/api/auth/verify", { email: client.email, code: codeFor(client.email) });
    const results = await Promise.all([verify(), verify()]);
    assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
    assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_client_sessions").get().n, 1);
    assert.equal(workspaceSnapshot(db).clients.length, 1);
  });

  test("a stale challenge cannot reclaim an account after an email change", async () => {
    const db = await workspaceD1();
    await signUp(db);
    const post = (path, body) => handleClientAuthApi(db, req(path, { method: "POST", origin: ORIGIN, body }));
    assert.equal((await post("/api/auth/code", { email: client.email })).status, 200);
    await commitWorkspace(db, state => { state.clients[0].email = "changed@example.invalid"; });
    const result = await post("/api/auth/verify", { email: client.email, code: codeFor(client.email) });
    assert.equal(result.status, 400);
    assert.equal(cookiePair(result), "");
    assert.equal(workspaceSnapshot(db).clients[0].email, "changed@example.invalid");
  });

  test("expired verification cannot leave pending profile data behind", async () => {
    const db = await workspaceD1();
    const post = (path, body) => handleClientAuthApi(db, req(path, { method: "POST", origin: ORIGIN, body }));
    assert.equal((await post("/api/auth/register", client)).status, 200);
    db.raw.exec("UPDATE cn_client_codes SET expires_at = '2000-01-01T00:00:00.000Z'");
    assert.equal((await post("/api/auth/verify", { email: client.email, code: codeFor(client.email) })).status, 400);
    assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_client_codes").get().n, 0);
    assert.equal(workspaceSnapshot(db).clients.length, 0);
  });

  test("maintenance removes abandoned verification details without another visit", async () => {
    const { expireAbandonedChallenges } = await import("../server/scheduled-jobs.ts");
    const db = await workspaceD1();
    const result = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    assert.equal(result.status, 200);
    const { expires_at } = db.raw.prepare("SELECT expires_at FROM cn_client_codes").get();
    assert.equal((await expireAbandonedChallenges(db, new Date(Date.parse(expires_at) - 1).toISOString())).meta.changes, 0);
    assert.equal((await expireAbandonedChallenges(db, expires_at)).meta.changes, 1);
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_client_codes").get().n, 0);
  });

  test("only same-origin browser requests can sign out and outages never confirm success", async () => {
    const db = await workspaceD1();
    const { cookie } = await signUp(db);
    const logout = origin => handleClientAuthApi(db, req("/api/auth/sign-out", { method: "POST", origin, cookie }));
    for (const origin of [undefined, "https://other.example.invalid"]) {
      assert.equal((await logout(origin)).status, 403);
    }
    db.raw.exec("CREATE TRIGGER unavailable BEFORE DELETE ON cn_client_sessions BEGIN SELECT RAISE(ABORT, 'unavailable'); END");
    const failed = await logout(ORIGIN);
    assert.equal(failed.status, 503);
    assert.equal(cookiePair(failed), "");
    assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM cn_client_sessions").get().n, 1);
  });

  test("sign-in by email, attempt limits and cooldown", async () => {
    const db = await workspaceD1();
    await signUp(db);
    outbox = [];
    const unknown = await handleClientAuthApi(db, req("/api/auth/code", { method: "POST", origin: ORIGIN, body: { email: "nobody@example.com" } }));
    assert.equal(unknown.status, 404);
    const sent = await handleClientAuthApi(db, req("/api/auth/code", { method: "POST", origin: ORIGIN, body: { email: client.email } }));
    assert.equal(sent.status, 200);
    const again = await handleClientAuthApi(db, req("/api/auth/code", { method: "POST", origin: ORIGIN, body: { email: client.email } }));
    assert.equal(again.status, 429);
    for (let i = 0; i < 5; i += 1) {
      const bad = await handleClientAuthApi(db, req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: client.email, code: "111111" } }));
      assert.equal(bad.status, 400);
    }
    const locked = await handleClientAuthApi(
      db,
      req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: client.email, code: codeFor(client.email) } }),
    );
    assert.equal(locked.status, 400);
    assert.match((await locked.json()).error, /Too many attempts/);
  });

  test("nobody can claim or overwrite another client's record", async () => {
    const db = await workspaceD1();
    // A client created by staff (never signed up).
    await mutateWorkspace(db, staff, { action: "create-client", name: "Victim Person", email: "victim@example.com", phone: "27831111111" });
    outbox = [];
    // Attacker registers with the victim's email and their own phone: the code goes to the victim's inbox.
    const attempt = await handleClientAuthApi(
      db,
      req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, email: "victim@example.com", phone: "0829999999" } }),
    );
    assert.equal(attempt.status, 200);
    assert.deepEqual(outbox.map((mail) => mail.to), [["victim@example.com"]]);
    const victim = workspaceSnapshot(db).clients.find((row) => row.email === "victim@example.com");
    assert.equal(victim.phone, "27831111111");
    assert.equal(victim.name, "Victim Person");
    const guess = await handleClientAuthApi(db, req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { email: "victim@example.com", code: "123456" } }));
    assert.equal(guess.status, 400);

    // Registration can't edit an account that is already verified.
    await signUp(db, { ...client, fullName: "Owner Person", email: "owner@example.com", phone: "0827777777" });
    const hijack = await handleClientAuthApi(
      db,
      req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, email: "owner@example.com", phone: "0826666666" } }),
    );
    assert.equal(hijack.status, 409);
    assert.equal(workspaceSnapshot(db).clients.find((row) => row.email === "owner@example.com").phone, "27827777777");

    // A verified client's mobile can't be reused by a different email.
    await signUp(db);
    const reuse = await handleClientAuthApi(
      db,
      req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, email: "other@example.com" } }),
    );
    assert.equal(reuse.status, 400);
    assert.match((await reuse.json()).error, /belongs to another account/);
  });

  test("no mail service means no code and no leak", async () => {
    configureWorker({ mail: false });
    const db = await workspaceD1();
    const response = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    assert.equal(response.status, 503);
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_client_codes").get().n, 0);
    configureWorker();
    mailUp = false;
    const failed = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    assert.equal(failed.status, 503);
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_client_codes").get().n, 0);
  });

  test("registration validation and consent", async () => {
    const db = await workspaceD1();
    const cases = [
      [{ ...client, fullName: "Jane" }, "Enter your full name."],
      [{ ...client, email: "not-an-email" }, "Enter a real email address."],
      [{ ...client, phone: "123" }, "Enter a South African mobile number."],
      [{ ...client, city: "" }, "Enter your city."],
      [{ ...client, consent: false }, /privacy notice/],
    ];
    for (const [body, message] of cases) {
      const response = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body }));
      assert.equal(response.status, 400);
      const error = (await response.json()).error;
      if (message instanceof RegExp) assert.match(error, message);
      else assert.equal(error, message);
    }
  });

  test("quotes need a verified session; the portal only shows the signed-in client's data", async () => {
    const db = await workspaceD1();
    const anonymous = await handleQuoteApi(db, req("/api/quote", { method: "POST", origin: ORIGIN, body: { lines: [{ name: "Barrel" }] } }), null);
    assert.equal(anonymous.status, 401);
    const jane = await signUp(db);
    const bob = await signUp(db, { ...client, fullName: "Bob Other", email: "bob@example.com", phone: "0821234567" });

    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { lines: [{ name: "Barrel", qty: 1 }], message: "Build", fullName: "Someone Else" } }),
      null,
    );
    assert.equal(created.status, 200);
    const { id: quoteId } = await created.json();
    assert.ok(outbox.some((mail) => mail.subject.includes("New quote request")));
    assert.ok(outbox.some((mail) => mail.to.includes("jane.client@example.com") && mail.subject.includes("received your quote request")));

    // Staff create a document for each client and reply to Jane.
    const state = workspaceSnapshot(db);
    const janeId = state.clients.find((row) => row.email === "jane.client@example.com").id;
    const bobId = state.clients.find((row) => row.email === "bob@example.com").id;
    await mutateWorkspace(db, staff, { action: "create-document", clientId: janeId, kind: "invoice", number: "INV-1", amountCents: 1000 });
    await mutateWorkspace(db, staff, { action: "create-document", clientId: bobId, kind: "invoice", number: "INV-2", amountCents: 2000 });
    await mutateWorkspace(db, staff, { action: "message", clientId: janeId, body: "Hello Jane" });
    assert.ok(outbox.some((mail) => mail.to.includes("jane.client@example.com") && mail.subject === "New message from Custom Nation"));

    const portal = await handleClientPortalApi(db, req("/api/client/portal", { cookie: jane.cookie }), "/api/client/portal");
    assert.equal(portal.status, 200);
    const view = await portal.json();
    assert.equal(view.user.email, "jane.client@example.com");
    assert.deepEqual(view.documents.map((doc) => doc.number), ["INV-1"]);
    assert.deepEqual(view.quoteRequests.map((q) => q.id), [quoteId]);
    assert.equal(view.quoteRequests[0].books_partner_id, undefined);
    assert.deepEqual(view.messages.map((m) => m.body), ["Hello Jane"]);

    const bobDoc = workspaceSnapshot(db).documents.find((doc) => doc.number === "INV-2");
    const probe = await handleClientPortalApi(db, req(`/api/client/documents/${bobDoc.id}`, { cookie: jane.cookie }), `/api/client/documents/${bobDoc.id}`);
    assert.equal(probe.status, 404);
    const own = await handleClientPortalApi(db, req(`/api/client/documents/${bobDoc.id}`, { cookie: bob.cookie }), `/api/client/documents/${bobDoc.id}`);
    assert.equal(own.status, 200);
    assert.equal((await own.json()).document.number, "INV-2");

    const message = await handleClientPortalApi(
      db,
      req("/api/client/messages", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { body: "Thanks!", clientId: bobId } }),
      "/api/client/messages",
    );
    assert.equal(message.status, 200);
    const stored = workspaceSnapshot(db).messages.at(-1);
    assert.equal(stored.client_id, janeId);
    assert.equal(stored.direction, "client");

    const signedOut = await handleClientPortalApi(db, req("/api/client/portal"), "/api/client/portal");
    assert.equal(signedOut.status, 401);

    // Staff never receive client session or code data.
    const staffView = await readStaffWorkspace(db, staff);
    assert.equal(staffView.sessions, undefined);
    assert.equal(staffView.otps, undefined);
  });

  test("Turnstile bot check guards sign-up and sign-in once its keys are set", async () => {
    const db = await workspaceD1();
    const config = await (await handleClientAuthApi(db, req("/api/auth/config"))).json();
    assert.equal(config.turnstileSiteKey, null);
    Object.assign(workerEnv, { TURNSTILE_SECRET_KEY: "ts-secret", TURNSTILE_SITE_KEY: "ts-site" });
    assert.equal((await (await handleClientAuthApi(db, req("/api/auth/config"))).json()).turnstileSiteKey, "ts-site");
    assert.equal(await accessResponse(req("/api/auth/config"), { env }), null);
    const bot = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    assert.equal(bot.status, 403);
    const forged = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, turnstile: "fake" } }));
    assert.equal(forged.status, 403);
    assert.equal(outbox.length, 0, "no code is emailed to bots");
    const human = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, turnstile: "human-token" } }));
    assert.equal(human.status, 200, await human.clone().text());
    const signInBot = await handleClientAuthApi(db, req("/api/auth/code", { method: "POST", origin: ORIGIN, body: { email: client.email } }));
    assert.equal(signInBot.status, 403);
  });

  test("WhatsApp confirmation gates quotes once it is switched on", async () => {
    const db = await workspaceD1();
    const quote = (cookie) =>
      handleQuoteApi(db, req("/api/quote", { method: "POST", origin: ORIGIN, cookie, body: { lines: [{ name: "Barrel", qty: 1 }], message: "Build" } }), null);
    const jane = await signUp(db);
    assert.equal(jane.user.phone_verified, true, "email-only while WhatsApp is off");
    assert.equal(jane.user.whatsappRequired, false);

    Object.assign(workerEnv, { WHATSAPP_TOKEN: "wa-token", WHATSAPP_PHONE_NUMBER_ID: "123", WHATSAPP_OTP_TEMPLATE: "sign_up_otp" });
    const me = await (await handleClientAuthApi(db, req("/api/auth/me", { cookie: jane.cookie }))).json();
    assert.equal(me.user.verified, true);
    assert.equal(me.user.whatsappRequired, true);
    assert.equal(me.user.phone_verified, false);
    const blocked = await quote(jane.cookie);
    assert.equal(blocked.status, 403);
    assert.equal((await blocked.json()).code, "WHATSAPP_REQUIRED");

    // Signed-out callers can't trigger messages.
    const anon = await handleClientAuthApi(db, req("/api/auth/whatsapp/send", { method: "POST", origin: ORIGIN, body: {} }));
    assert.equal(anon.status, 401);
    // A number that isn't on WhatsApp fails cleanly and leaves no code behind.
    const bad = await handleClientAuthApi(db, req("/api/auth/whatsapp/send", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { phone: "082 999 9999" } }));
    assert.equal(bad.status, 502);
    assert.equal(db.raw.prepare("SELECT count(*) n FROM cn_client_codes").get().n, 0);

    const sent = await handleClientAuthApi(db, req("/api/auth/whatsapp/send", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { phone: "083 111 2222" } }));
    assert.equal(sent.status, 200, await sent.clone().text());
    const sentBody = await sent.json();
    assert.equal(waOutbox.length, 1);
    assert.equal(waOutbox[0].to, "27831112222");
    assert.equal(waOutbox[0].template.name, "sign_up_otp");
    const code = waOutbox[0].template.components[0].parameters[0].text;
    assert.match(code, /^\d{6}$/);
    assert.equal(JSON.stringify(sentBody).includes(code), false);
    const again = await handleClientAuthApi(db, req("/api/auth/whatsapp/send", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { phone: "083 111 2222" } }));
    assert.equal(again.status, 429, "one-minute cooldown");

    const wrong = await handleClientAuthApi(db, req("/api/auth/whatsapp/verify", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { code: "000000" } }));
    assert.equal(wrong.status, 400);
    const ok = await handleClientAuthApi(db, req("/api/auth/whatsapp/verify", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { code } }));
    assert.equal(ok.status, 200, await ok.clone().text());
    const user = (await ok.json()).user;
    assert.equal(user.whatsappVerified, true);
    assert.equal(user.phone_verified, true);
    assert.equal(user.phone, "27831112222");
    assert.ok(outbox.some((mail) => mail.subject.includes("WhatsApp confirmed")));
    assert.equal((await quote(jane.cookie)).status, 200);

    // The same WhatsApp number can't be confirmed on a second account.
    const bob = await signUp(db, { ...client, fullName: "Bob Other", email: "bob@example.com", phone: "0821234567" });
    const taken = await handleClientAuthApi(db, req("/api/auth/whatsapp/send", { method: "POST", origin: ORIGIN, cookie: bob.cookie, body: { phone: "083 111 2222" } }));
    assert.equal(taken.status, 409);
  });

  test("marking a quote 'quoted' stores the amount and emails the client", async () => {
    const db = await workspaceD1();
    const jane = await signUp(db);
    const created = await handleQuoteApi(db, req("/api/quote", { method: "POST", origin: ORIGIN, cookie: jane.cookie, body: { lines: [{ name: "Barrel" }] } }), null);
    const { id } = await created.json();
    outbox = [];
    const quoted = await handleQuoteApi(db, req("/api/quote", { method: "POST", origin: ORIGIN, body: { action: "update-status", id, status: "quoted", totalCents: 1234500 } }), staff);
    assert.equal(quoted.status, 200);
    assert.equal(workspaceSnapshot(db).quoteRequests[0].total_cents, 1234500);
    assert.ok(outbox.some((mail) => mail.to.includes("jane.client@example.com") && /quotation .* is ready/.test(mail.subject)));
    const bogus = await handleQuoteApi(db, req("/api/quote", { method: "POST", origin: ORIGIN, body: { action: "update-status", id, status: "hacked" } }), staff);
    assert.equal(bogus.status, 400);
  });

  test("anonymous portal reads reject before opening workspace data", async () => {
    const db = { prepare() { throw new Error("unexpected database access"); } };
    const path = "/api/client/portal";
    assert.equal((await handleClientPortalApi(db, req(path), path)).status, 401);
  });

  test("portal GET preserves staff profile edits, isolates accounts and never provisions missing profiles", async () => {
    const db = await workspaceD1();
    const { ensureRelationalSchema } = await import("../server/db-bootstrap.ts");
    await ensureRelationalSchema(db);
    const { cookie } = await signUp(db);
    const get = () => handleClientPortalApi(db, req("/api/client/portal", { cookie }), "/api/client/portal");
    const changes = () => db.raw.prepare("SELECT total_changes() n").get().n;
    db.raw.exec("UPDATE cn_clients SET name = 'Staff correction', phone = 'private'");
    const before = changes();
    for (let i = 0; i < 2; i++) {
      const result = await get();
      assert.equal(result.status, 200);
      assert.equal((await result.json()).trackingUnavailable, false);
      assert.equal(changes(), before);
    }
    assert.equal(db.raw.prepare("SELECT name FROM cn_clients").get().name, "Staff correction");
    db.raw.exec("UPDATE cn_clients SET email = 'other@example.invalid'");
    const changed = changes();
    const missing = await get();
    assert.equal(missing.status, 200);
    const body = await missing.json();
    assert.equal(body.trackingUnavailable, true);
    assert.deepEqual(body.messages, []);
    assert.doesNotMatch(JSON.stringify(body), /other@example\.invalid|Staff correction/);
    assert.equal(changes(), changed);
    db.raw.exec("INSERT INTO cn_clients (id, name, email, phone, notes, created_at, updated_at) VALUES ('different', 'Another', 'jane.client@example.com', '', '', '', '')");
    const conflicting = changes();
    assert.equal((await (await get()).json()).trackingUnavailable, true);
    assert.equal(changes(), conflicting);
  });

  test("concurrent writers don't lose each other's changes", async () => {
    const db = await workspaceD1();
    await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        commitWorkspace(db, async (state) => {
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));
          state.audit.push({ id: `entry-${index}` });
        }, 50),
      ),
    );
    assert.equal(workspaceSnapshot(db).audit.length, 12);
  });

  test("USA purchase order ticks the journey only after the email is sent", async () => {
    const db = await workspaceD1();
    await mutateWorkspace(db, staff, { action: "create-client", name: "Sam Buyer", email: "sam@example.com" });
    const clientId = workspaceSnapshot(db).clients[0].id;
    await mutateWorkspace(db, staff, { action: "create-journey", clientId, title: "Build 1" });
    const journeyId = workspaceSnapshot(db).journeys[0].id;
    await mutateWorkspace(db, staff, { action: "send-purchase-order", journeyId });
    assert.equal(workspaceSnapshot(db).journeys[0].checks.includes("usa-order"), false);
    mailUp = false;
    await mutateWorkspace(db, staff, { action: "process-outbox" });
    assert.equal(workspaceSnapshot(db).outbox[0].status, "blocked");
    assert.equal(workspaceSnapshot(db).journeys[0].checks.includes("usa-order"), false);
    // A new queued job goes out once mail is back.
    mailUp = true;
    await mutateWorkspace(db, staff, { action: "send-purchase-order", journeyId });
    await mutateWorkspace(db, staff, { action: "process-outbox" });
    const after = workspaceSnapshot(db);
    assert.equal(after.outbox[0].status, "done");
    assert.equal(after.journeys[0].checks.includes("usa-order"), true);
  });

  test("newsletter saves locally, conceals membership, and is rate limited", async () => {
    const db = await workspaceD1();
    const first = await handleNewsletterApi(
      req("/api/newsletter", { method: "POST", origin: ORIGIN, body: { email: "Reader@Example.com", name: "Reader" }, ip: "203.0.113.9" }),
      db,
    );
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), { ok: true });
    const again = await handleNewsletterApi(req("/api/newsletter", { method: "POST", origin: ORIGIN, body: { email: "reader@example.com" }, ip: "203.0.113.9" }), db);
    assert.equal(again.status, 200);
    assert.deepEqual(await again.json(), { ok: true });
    const rows = await db.prepare("SELECT email, name FROM cn_newsletter_signups").all();
    assert.deepEqual(rows.results, [{ email: "reader@example.com", name: "Reader" }]);
    for (let i = 0; i < 6; i += 1) {
      await handleNewsletterApi(req("/api/newsletter", { method: "POST", origin: ORIGIN, body: { email: "reader@example.com" }, ip: "203.0.113.9" }), db);
    }
    const limited = await handleNewsletterApi(req("/api/newsletter", { method: "POST", origin: ORIGIN, body: { email: "reader@example.com" }, ip: "203.0.113.9" }), db);
    assert.equal(limited.status, 429);
    const bad = await handleNewsletterApi(req("/api/newsletter", { method: "POST", origin: ORIGIN, body: { email: "not-an-email" }, ip: "203.0.113.10" }), db);
    assert.equal(bad.status, 400);
  });

  test("prices live in D1: staff save them, /usa and Go Custom read them, nobody gets a 503", async () => {
    const db = await workspaceD1();
    resetPriceTablesForTests();
    const empty = await handleUsaPricesApi(req("/api/usa/prices"), db);
    assert.equal(empty.status, 200);
    assert.equal(await handlePricesApi(db, req("/api/prices"), null).then((r) => r.status), 401);
    const saved = await handlePricesApi(
      db,
      req("/api/prices", { method: "POST", origin: ORIGIN, body: { action: "save", code: "TT-DIAMOND", name: "Triggertech Diamond Single Stage Trigger - Pro Flat", amountZar: 7245.44, shelf: "triggers" } }),
      staff,
    );
    assert.equal(saved.status, 200);
    const list = await (await handlePricesApi(db, req("/api/prices"), staff)).json();
    assert.equal(list.prices.length, 1);
    assert.equal(list.prices[0].amount_cents, 724544);
    const bad = await handlePricesApi(db, req("/api/prices", { method: "POST", origin: ORIGIN, body: { action: "save", code: "", name: "x", amountZar: -1 } }), staff);
    assert.equal(bad.status, 400);
    const go = await handleGoCustomPricesApi(req("/api/go-custom/prices"), db);
    assert.equal(go.status, 200);
    const off = await handlePricesApi(db, req("/api/prices", { method: "POST", origin: ORIGIN, body: { action: "deactivate", code: "TT-DIAMOND" } }), staff);
    assert.equal(off.status, 200);
    const after = await (await handlePricesApi(db, req("/api/prices"), staff)).json();
    assert.equal(after.prices[0].active, 0);
  });

  test("Slack quote alerts are a quiet no-op without the webhook secret", async () => {
    assert.equal(slackQuotesConfigured(), false);
    const result = await postQuotesSlack("New quote request", ["Client: Test"]);
    assert.equal(result.ok, false);
    assert.equal(result.skipped, true);
    assert.equal(slackEscape("<a&b>"), "&lt;a&amp;b&gt;");
  });

  test("public calculator gets one rounded total; the rate card is staff-only", async () => {
    const db = await workspaceD1();
    const estimate = await handleLandedCostApi("/api/usa/estimate", req("/api/usa/estimate?usd=500&origin=other"), null, db);
    assert.equal(estimate.status, 200);
    const body = await estimate.json();
    assert.deepEqual(Object.keys(body).sort(), ["currency", "totalZar"]);
    assert.equal(body.totalZar % 50, 0);
    assert.ok(body.totalZar > 0);
    const denied = await handleLandedCostApi("/api/usa/rates", req("/api/usa/rates"), null, db);
    assert.equal(denied.status, 401);
    const card = await handleLandedCostApi("/api/usa/rates", req("/api/usa/rates"), staff, db);
    assert.equal(typeof (await card.json()).rates.vatPercent, "number");
    assert.equal(await accessResponse(req("/api/usa/estimate"), { env }), null);
    assert.equal((await accessResponse(req("/api/usa/rates"), { env })).status, 401);
    const calculator = await readFile(new URL("../src/components/landed-cost-calculator.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(calculator, /landed-cost-rates|@\/lib\/landed-cost/);
  });
});

function verificationStream(chunks, { stall = false, length, signal } = {}) {
  const headers = { origin: ORIGIN, "content-type": "application/json" };
  if (length !== undefined) headers["content-length"] = String(length);
  let pulls = 0;
  let cancelled = false;
  const request = new Request(ORIGIN + "/api/auth/verify", {
    method: "POST", headers, signal, duplex: "half",
    body: new ReadableStream({
      pull(controller) {
        const chunk = chunks[pulls++];
        if (chunk) controller.enqueue(chunk);
        else if (!stall) controller.close();
      },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 }),
  });
  return { request, stats: () => [pulls, cancelled, request.body.locked] };
}

test("account verification reads at most the permitted UTF-8 body before validation", async () => {
  const db = { prepare() { assert.fail("unexpected database access"); } };
  const payload = JSON.stringify({ email: "", note: "Zoë" });
  const encode = value => new TextEncoder().encode(value);
  const limit = encode(payload + " ".repeat(16384 - encode(payload).length));
  for (const length of [undefined, 1, 16385]) {
    const stream = verificationStream([limit, encode(" "), encode("unread")], { length });
    const result = await handleClientAuthApi(db, stream.request);
    assert.equal(result.status, 413);
    assert.equal(result.headers.has("set-cookie"), false);
    assert.deepEqual(stream.stats(), [length === 16385 ? 0 : 2, true, false]);
  }
  const split = limit.indexOf(0xc3) + 1;
  const exact = verificationStream([limit.slice(0, split), limit.slice(split)]);
  const result = await handleClientAuthApi(db, exact.request);
  assert.equal(result.status, 400);
  assert.match((await result.json()).error, /real email address/);
  assert.equal(exact.request.body.locked, false);
});

test("account verification releases disconnected and stalled input before any challenge access", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const abort of [true, false]) {
    const controller = new AbortController();
    const stream = verificationStream([], { stall: true, signal: controller.signal });
    const pending = handleClientAuthApi({ prepare() { assert.fail("unexpected database access"); } }, stream.request);
    await new Promise(resolve => setImmediate(resolve));
    if (abort) controller.abort();
    else t.mock.timers.tick(10_000);
    const result = await Promise.race([pending, new Promise(resolve => setImmediate(() => resolve(null)))]);
    assert.equal(result?.status, 408);
    assert.equal(result.headers.has("set-cookie"), false);
    assert.deepEqual(stream.stats(), [1, true, false]);
  }
});

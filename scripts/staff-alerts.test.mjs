import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { workspaceD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";

const { backupMailHealth, notifyStaff, notifyStaffMail, mailRoutes } = await import("../server/mailer.ts");
const { handleMailEvent, retryStaffAlerts, staffAlertHealth, MAX_ATTEMPTS } = await import("../server/staff-alerts.ts");
const realFetch = globalThis.fetch;
const noWait = async () => {};
const quote = { subject: "New quote request 0000TEST from Sam Tester", text: "quote", html: "<html><body style=\"margin:0\"><p>quote</p></body></html>" };

afterEach(() => {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
  globalThis.fetch = realFetch;
});

/** Both mail routes, recording what each one sent. `state` can break either route. */
async function setup(state = {}) {
  const db = await workspaceD1();
  await ensureRelationalSchema(db);
  const cloudflare = [];
  const backup = [];
  globalThis.fetch = async (_url, init) => {
    if (state.backupDown) return new Response("{}", { status: 503 });
    backup.push(JSON.parse(init.body));
    return new Response(null, { status: 204 });
  };
  Object.assign(workerEnv, {
    DB: db,
    EMAIL: {
      send: async (message) => {
        if (state.cloudflareDown) throw Object.assign(new Error("down"), { code: "E_DOWN" });
        cloudflare.push(message);
        return { messageId: `<m${cloudflare.length}@customnation.co.za>` };
      },
    },
    HOSTINGER_AGENTIC_EMAIL_API_KEY: "h-token",
    HOSTINGER_MAILBOX_RESOURCE_ID: "mbox",
  });
  const rows = () => db.raw.prepare("SELECT * FROM cn_staff_alerts ORDER BY recipient").all();
  return { db, cloudflare, backup, rows };
}

const refused = (messageId, type = "bounced") => ({
  type: `cf.email.sending.message.${type}`,
  payload: { messageId, recipient: "sales@customnation.co.za", delivery: { smtpResponse: "550 blocked using a blocklist" } },
});

describe("staff alerts", () => {
  it("sends quote alerts to sales@ and info@ as separate copies, and other alerts to sales@ only", async () => {
    const { cloudflare, backup, rows } = await setup();
    assert.deepEqual(await notifyStaffMail(quote), { ok: true });
    assert.deepEqual(cloudflare.map((mail) => mail.to).flat().sort(), ["info@customnation.co.za", "sales@customnation.co.za"]);
    assert.equal(cloudflare.length, 2);
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    assert.deepEqual(cloudflare[2].to, ["sales@customnation.co.za"]);
    assert.equal(backup.length, 0);
    assert.deepEqual(rows().map((row) => row.status), ["sent", "sent", "sent"]);
  });

  it("sends a refused alert again by the backup route, once, and says why", async () => {
    const { db, cloudflare, backup, rows } = await setup();
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    const id = "m1@customnation.co.za";
    assert.equal(await handleMailEvent(db, mailRoutes(), refused(id), noWait), "resent");
    assert.equal(await handleMailEvent(db, mailRoutes(), refused(id), noWait), "ignored");
    assert.equal(cloudflare.length, 1);
    assert.equal(backup.length, 1);
    assert.deepEqual(backup[0].to, ["sales@customnation.co.za"]);
    assert.match(backup[0].text, /^The first copy of this alert was refused/);
    assert.match(backup[0].text, /Hello/);
    assert.equal(rows()[0].status, "resent");
    assert.match(rows()[0].error, /blocklist/);
    assert.match((await staffAlertHealth(db)).detail, /^1 alert refused at first/);
  });

  it("resends through Cloudflare when the backup is down, and waits longer after a second refusal", async () => {
    const { db, cloudflare, rows } = await setup({ backupDown: true });
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    assert.equal(await handleMailEvent(db, mailRoutes(), refused("m1@customnation.co.za"), noWait), "resent");
    assert.equal(cloudflare.length, 2);
    assert.equal(await handleMailEvent(db, mailRoutes(), refused("m2@customnation.co.za"), noWait), "retry");
    assert.equal(cloudflare.length, 2, "not sent again straight away");
    assert.equal(rows()[0].status, "retry");
    const wait = Date.parse(rows()[0].next_attempt_at) - Date.now();
    assert.ok(wait > 9 * 60_000 && wait <= 10 * 60_000, String(wait));
    assert.equal(await retryStaffAlerts(db, mailRoutes(), new Date(Date.now() + 11 * 60_000).toISOString()), 1);
    assert.equal(cloudflare.length, 3);
  });

  it("reports whether Hostinger accepts the backup key", async () => {
    await setup();
    for (const [status, expected] of [[200, "working"], [401, "error"], [503, "error"]]) {
      globalThis.fetch = async () => new Response("{}", { status });
      assert.equal((await backupMailHealth()).status, expected);
    }
    delete workerEnv.HOSTINGER_AGENTIC_EMAIL_API_KEY;
    assert.equal((await backupMailHealth()).status, "not_configured");
  });

  it("puts the note inside the page of an HTML alert", async () => {
    const { db, cloudflare, backup } = await setup();
    await notifyStaffMail(quote);
    const sales = cloudflare.findIndex((mail) => mail.to[0] === "sales@customnation.co.za") + 1;
    await handleMailEvent(db, mailRoutes(), refused(`<m${sales}@customnation.co.za>`, "rejected"), noWait);
    assert.equal(backup.length, 1);
    assert.match(backup[0].html, /<body style="margin:0"><p[^>]*>The first copy/);
  });

  it("ignores client mail and events that are not refusals", async () => {
    const { db, backup } = await setup();
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    assert.equal(await handleMailEvent(db, mailRoutes(), refused("someone-else"), noWait), "ignored");
    assert.equal(await handleMailEvent(db, mailRoutes(), refused("m1@customnation.co.za", "delivered"), noWait), "ignored");
    assert.equal(await handleMailEvent(db, mailRoutes(), undefined, noWait), "ignored");
    assert.equal(backup.length, 0);
  });

  it("finds an alert whose message id is stored just after the refusal arrives", async () => {
    const { db, backup } = await setup();
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    db.raw.exec("UPDATE cn_staff_alerts SET message_id = ''");
    const late = async () => db.raw.exec("UPDATE cn_staff_alerts SET message_id = 'm1@customnation.co.za'");
    assert.equal(await handleMailEvent(db, mailRoutes(), refused("m1@customnation.co.za"), late), "resent");
    assert.equal(backup.length, 1);
  });

  it("keeps trying when both routes are down, then gives up and says so", async () => {
    const state = { cloudflareDown: true, backupDown: true };
    const { db, backup, rows } = await setup(state);
    assert.equal((await notifyStaff("New enquiry: Sam", ["Hello"])).ok, false);
    assert.equal(rows()[0].status, "retry");
    assert.equal(await retryStaffAlerts(db, mailRoutes()), 0, "not due yet");
    assert.equal(rows()[0].attempts, 1);
    assert.equal((await staffAlertHealth(db)).status, "error");

    state.backupDown = false;
    assert.equal(await retryStaffAlerts(db, mailRoutes(), new Date(Date.now() + 6 * 60_000).toISOString()), 1);
    assert.equal(backup.length, 1);
    assert.equal(rows()[0].status, "sent");
    assert.equal((await staffAlertHealth(db)).status, "working");

    state.backupDown = true;
    await notifyStaff("New enquiry: Kim", ["Hello"], ["kim@example.test"]);
    for (let i = 0; i < MAX_ATTEMPTS + 2; i += 1) await retryStaffAlerts(db, mailRoutes(), new Date(Date.now() + 24 * 3600_000).toISOString());
    const kim = rows().find((row) => row.recipient === "kim@example.test");
    assert.equal(kim.status, "failed");
    assert.equal(kim.attempts, MAX_ATTEMPTS);
    assert.match((await staffAlertHealth(db)).detail, /could not be delivered/);
  });

  it("picks up an alert cut off mid-send and drops settled alerts after 30 days", async () => {
    const { db, backup, rows } = await setup();
    await notifyStaff("New enquiry: Sam", ["Hello"]);
    db.raw.exec("UPDATE cn_staff_alerts SET status = 'sending', message_id = ''");
    assert.equal(await retryStaffAlerts(db, mailRoutes(), new Date(Date.now() + 11 * 60_000).toISOString()), 1);
    assert.equal(backup.length, 1);
    await retryStaffAlerts(db, mailRoutes(), new Date(Date.now() + 31 * 24 * 3600_000).toISOString());
    assert.equal(rows().length, 0);
  });

  it("still sends when the alert can't be recorded", async () => {
    const { cloudflare } = await setup();
    workerEnv.DB = { prepare() { throw new Error("no such table"); } };
    assert.deepEqual(await notifyStaff("New enquiry: Sam", ["Hello"]), { ok: true });
    assert.equal(cloudflare.length, 1);
  });
});

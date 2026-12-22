import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { workspaceD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleOperationsApi } from "../server/operations-api.ts";
import { handleClientPortalApi } from "../server/client-portal-api.ts";
import { createSession } from "../server/client-session.ts";
import { upsertClient } from "../server/operations-store.ts";
import { commitWorkspace } from "../server/workspace-row.ts";
import { JOURNEY_STEPS } from "../server/workspace-migration.ts";
import { clientJourneyStep, clientJourneySteps, journeyEmailNotice } from "../src/lib/order-journey.ts";

const staff = { name: "Staff", email: "staff@customnation.co.za" };
afterEach(() => {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
});

function captureMail() {
  const sent = [];
  workerEnv.EMAIL = { send: async (message) => (sent.push(message), { messageId: "m" }) };
  return sent;
}

async function setup() {
  const db = await workspaceD1();
  await ensureRelationalSchema(db);
  const client = await upsertClient(db, { id: "client-1", name: "Test Client", email: "client@example.co.za", phone: "0825551234" });
  await commitWorkspace(db, (state) => {
    const row = state.clients.find((c) => c.id === client.id);
    if (row) row.email_verified = true;
    else state.clients.push({ ...client, email_verified: true });
  });
  const cookie = `cn_session=${await createSession(db, client.id)}`;
  const ops = async (path, body) => {
    const request = new Request(`https://customnation.co.za${path}`, body ? { method: "POST", body: JSON.stringify(body) } : {});
    const res = await handleOperationsApi(path, request, staff, db, {});
    return { status: res.status, data: await res.json() };
  };
  const portal = async () => {
    const res = await handleClientPortalApi(db, new Request("https://customnation.co.za/api/client/portal", { headers: { cookie } }), "/api/client/portal");
    assert.equal(res.status, 200);
    return res.json();
  };
  const open = async (originRegion = "usa") =>
    (await ops("/api/operations/journeys/action", { action: "create", clientId: client.id, title: "CN-TEST-1", originRegion })).data.id;
  return { db, client, ops, portal, open };
}

describe("customer journey: what staff save, what the client is emailed, what the portal shows", () => {
  it("client stages cover exactly the stages staff can save", () => {
    assert.deepEqual(clientJourneySteps("usa").map((s) => s.id), JOURNEY_STEPS.map((s) => s.id));
    assert.deepEqual(clientJourneySteps("local").map((s) => s.id), JOURNEY_STEPS.filter((s) => !s.importOnly).map((s) => s.id));
  });

  for (const { id: step } of JOURNEY_STEPS) {
    it(`${step}: emails the client once and shows the same stage in the portal`, async () => {
      const sent = captureMail();
      const { ops, portal, open } = await setup();
      const journeyId = await open();
      const saved = await ops("/api/operations/journeys/action", {
        action: "update", journeyId, originRegion: "usa", currentStep: step,
        checks: ["usa-order"], dealerName: "Test Dealer", serials: "SN-1", travelDate: "2026-12-23", note: "Leaves <today> & lands tomorrow", notifyClient: true,
      });
      assert.deepEqual(saved.data.email, { status: "sent", to: "client@example.co.za" });
      const { label } = clientJourneyStep(step, "usa");
      assert.equal(sent.length, 1);
      assert.deepEqual(sent[0].to, ["client@example.co.za"]);
      assert.equal(sent[0].subject, `Order update: ${label} (CN-TEST-1)`);
      assert.match(sent[0].text, /Leaves <today> & lands tomorrow/);
      assert.match(sent[0].html, /Leaves &lt;today&gt; &amp; lands tomorrow/);
      assert.equal(sent[0].text.includes("23 December 2026"), step !== "collected");
      assert.doesNotMatch(sent[0].html, /undefined|No items were attached|Quotation/);

      const [journey] = (await portal()).orderJourneys;
      assert.equal(journey.current_step, step);
      assert.equal(journey.travel_date, "2026-12-23");
      assert.deepEqual(JSON.parse(journey.checks_json), ["usa-order"]);
      assert.equal(journey.updates.length, 1);
      assert.deepEqual(Object.keys(journey.updates[0]).sort(), ["created_at", "id", "note", "step"]);
      assert.equal(journey.updates[0].step, step);
    });
  }

  it("tells staff when the email did not go out, and keeps the saved stage", async () => {
    workerEnv.EMAIL = { send: async () => { throw new Error("down"); } };
    const { ops, open } = await setup();
    const journeyId = await open();
    const saved = await ops("/api/operations/journeys/action", { action: "update", journeyId, currentStep: "shipped", notifyClient: true });
    assert.equal(saved.data.email.status, "failed");
    assert.equal(journeyEmailNotice(saved.data.email.status, saved.data.email.to).ok, false);
    const detail = await ops(`/api/operations/journeys/${journeyId}`);
    assert.equal(detail.data.journey.current_step, "shipped");
    assert.equal(detail.data.updates[0].email, "failed");
  });

  it("saving silently sends nothing", async () => {
    const sent = captureMail();
    const { ops, open } = await setup();
    const saved = await ops("/api/operations/journeys/action", { action: "update", journeyId: await open(), currentStep: "shipped", notifyClient: false });
    assert.equal(saved.data.email.status, "skipped");
    assert.equal(sent.length, 0);
  });

  it("the Orders screen sends the same email and history", async () => {
    const sent = captureMail();
    const { ops, portal } = await setup();
    const { data } = await ops("/api/operations/orders/action", { action: "create-order", clientName: "Test Client", clientEmail: "client@example.co.za", title: "Test build" });
    const saved = await ops("/api/operations/orders/action", { action: "update-journey", orderId: data.order.id, originRegion: "europe", currentStep: "shipped" });
    assert.equal(saved.data.email.status, "sent");
    assert.equal(sent.at(-1).subject, "Order update: Left Europe (Test build)");
    const [journey] = (await portal()).orderJourneys;
    assert.equal(journey.updates[0].step, "shipped");
  });

  it("refuses an import stage on a local order", async () => {
    const { ops, open } = await setup();
    const saved = await ops("/api/operations/journeys/action", { action: "update", journeyId: await open("local"), originRegion: "local", currentStep: "shipped" });
    assert.equal(saved.status, 400);
  });

  it("reads updates saved before the stage was recorded with them", async () => {
    const { db, portal, open } = await setup();
    const journeyId = await open();
    await db
      .prepare("INSERT INTO cn_audit_log (id, entity_type, entity_id, action, summary, diff_json, created_at) VALUES ('old', 'journey', ?, 'update', 'Updated journey to Shipped from USA / Europe / NZ', '{}', '2026-12-21T10:36:42.365Z')")
      .bind(journeyId)
      .run();
    assert.equal((await portal()).orderJourneys[0].updates[0].step, "shipped");
  });

  it("shows the client replies sent from Operations, once, and never internal notes", async () => {
    captureMail();
    const { db, client, ops, portal } = await setup();
    await ops("/api/operations/clients/action", { action: "send-message", clientId: client.id, body: "Your rifle is on its way." });
    await db.prepare("INSERT INTO cn_messages (id, client_id, direction, channel, body, created_at) VALUES ('n1', ?, 'outbound', 'note', 'internal', '2026-12-21')").bind(client.id).run();
    const { messages } = await portal();
    assert.equal(messages.length, 1);
    assert.equal(messages[0].direction, "staff");
    assert.equal(messages[0].body, "Your rifle is on its way.");
  });
});

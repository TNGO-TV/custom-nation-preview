/**
 * Unified `/api/operations/*` REST endpoints for the 6-screen Operations back office.
 *
 * Security & UX guarantees:
 * - Every endpoint requires an authenticated staff actor (`401` otherwise).
 * - Licensing file downloads & purges are strictly restricted to `secure@customnation.co.za`.
 * - Every error is mapped to calm, plain-English staff copy; technical details go to structured server logs only.
 */
import {
  buildWhatsAppLink,
  cancelOrder,
  createOrderRecord,
  currentInvoice,
  invoiceDueDate,
  logAudit,
  paidOnDocument,
  readAuditLog,
  readClientDetail,
  readClientsList,
  readDocumentsList,
  readJourneyDetail,
  readJourneyUpdates,
  readJourneysList,
  readOrderDetail,
  readOrdersList,
  readOperationsSettings,
  readOutboxJobs,
  readUnifiedInbox,
  saveOperationsSettings,
  upsertClient,
  type StaffActor,
} from "./operations-store.ts";
import {
  downloadLicensingFile,
  isLicensingVaultOwner,
  purgeLicensingFilesOnIssue,
  VaultError,
} from "./licensing-vault.ts";
import { JOURNEY_STEPS, readWorkspaceParity, type JourneyStep, type OriginRegion } from "./workspace-migration.ts";
import { backupMailHealth, mailConfigured, sendMail } from "./mailer.ts";
import { staffAlertHealth } from "./staff-alerts.ts";
import { sendJourneyEmail } from "./journey-notify.ts";
import { clientJourneyStep, type JourneyEmailStatus } from "../src/lib/order-journey.ts";
import { sendWhatsAppQuoteReady, whatsappConfigured, whatsappQuoteConfigured } from "./whatsapp.ts";
import { postQuotesSlack, slackQuotesConfigured } from "./slack.ts";
import { turnstileSiteKey } from "./turnstile.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";
import { money } from "../src/lib/workspace.ts";

class OpsError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "OpsError";
    this.status = status;
  }
}

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

/** A local order never ships or lands, so those stages would leave the client on a stage they can't see. */
function assertStepFitsOrigin(step: JourneyStep, origin: OriginRegion) {
  if (origin === "local" && JOURNEY_STEPS.some((s) => s.id === step && s.importOnly)) {
    throw new OpsError(400, "Choose a stage that applies to a local South African order.");
  }
}

const chosenOrigin = (value: unknown): OriginRegion | null =>
  ["usa", "europe", "nz", "local"].includes(String(value)) ? (String(value) as OriginRegion) : null;

function orderPayload(order: Record<string, unknown>): Record<string, unknown> {
  try {
    const value = JSON.parse(String(order.payload_json || "{}"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 100_000) throw new OpsError(413, "That request is too large. Please trim the note and try again.");
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new OpsError(400, "We could not read that submission. Please refresh and try again.");
  }
}

function logServerError(context: string, err: unknown) {
  console.error(
    JSON.stringify({
      level: "error",
      scope: "operations-api",
      context,
      message: err instanceof Error ? err.message : String(err),
    }),
  );
}

export async function handleOperationsApi(
  path: string,
  request: Request,
  staff: StaffActor | null,
  db: D1Database,
  envObj: Record<string, unknown> = {},
): Promise<Response | null> {
  if (!path.startsWith("/api/operations")) return null;
  if (!staff) return json(401, { error: "Please sign in to Operations to continue." });

  try {
    const url = new URL(request.url);

    // 1. INBOX
    if (path === "/api/operations/inbox") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const data = await readUnifiedInbox(db, {
        type: url.searchParams.get("type") || "all",
        status: url.searchParams.get("status") || "open",
        query: url.searchParams.get("q") || "",
      });
      return json(200, { ...data, actor: staff, isVaultOwner: isLicensingVaultOwner(staff.email) });
    }

    if (path === "/api/operations/inbox/action") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readJson(request);
      const action = String(body.action || "");
      const kind = String(body.kind || "");
      const id = String(body.id || "");
      if (!id) throw new OpsError(400, "Choose an item first.");
      const now = new Date().toISOString();
      const nowSec = Math.floor(Date.now() / 1000);

      if (kind === "enquiry") {
        if (action === "assign") {
          await db
            .prepare("UPDATE cn_general_enquiries SET assigned_to = ?, status = 'in_progress', updated_at = ? WHERE id = ?")
            .bind(String(body.assignedTo || "").trim().slice(0, 120), nowSec, id)
            .run();
        } else if (action === "archive") {
          await db
            .prepare("UPDATE cn_general_enquiries SET archived_at = ?, status = 'closed', updated_at = ? WHERE id = ?")
            .bind(now, nowSec, id)
            .run();
        } else if (action === "restore") {
          await db
            .prepare("UPDATE cn_general_enquiries SET archived_at = NULL, status = 'in_progress', updated_at = ? WHERE id = ?")
            .bind(nowSec, id)
            .run();
        } else if (action === "reply") {
          const replyText = String(body.reply || "").trim().slice(0, 4000);
          if (!replyText) throw new OpsError(400, "Write a reply first.");
          const enq = await db.prepare("SELECT name, email, subject FROM cn_general_enquiries WHERE id = ?").bind(id).first<{
            name: string;
            email: string;
            subject: string;
          }>();
          if (!enq) throw new OpsError(404, "Enquiry not found.");
          if (enq.email && mailConfigured()) {
            await sendMail({
              to: enq.email,
              subject: `Re: ${enq.subject || "Your Custom Nation enquiry"}`,
              text: `Hi ${enq.name || "there"},\n\n${replyText}\n\nRegards,\n${staff.name}\nCustom Nation\nsales@customnation.co.za`,
            }).catch(() => null);
          }
          await db
            .prepare("UPDATE cn_general_enquiries SET status = 'closed', staff_reply_note = ?, updated_at = ? WHERE id = ?")
            .bind(replyText, nowSec, id)
            .run();
        } else if (action === "convert-to-order") {
          const enq = await db
            .prepare("SELECT name, email, phone, subject, message FROM cn_general_enquiries WHERE id = ?")
            .bind(id)
            .first<{ name: string; email: string; phone: string; subject: string; message: string }>();
          if (!enq) throw new OpsError(404, "Enquiry not found.");
          const created = await createOrderRecord(db, {
            source: "quote",
            clientName: enq.name || "",
            clientEmail: enq.email || "",
            clientPhone: enq.phone || "",
            title: enq.subject || "Website enquiry quote",
            notes: enq.message || "",
            payload: { fromEnquiryId: id, message: enq.message || "", subject: enq.subject || "" },
          });
          await db
            .prepare("UPDATE cn_general_enquiries SET status = 'in_progress', updated_at = ? WHERE id = ?")
            .bind(nowSec, id)
            .run();
          const orderId = String(created.order?.id || "");
          const reference = String(created.order?.reference || "");
          const clientId = created.order?.client_id ? String(created.order.client_id) : null;
          await logAudit(db, staff, "enquiry", id, "convert-to-order", `Converted enquiry to ${reference}`);
          return json(200, { ok: true, orderId, reference, clientId });
        }
        await logAudit(db, staff, "enquiry", id, action, `Inbox enquiry ${action}`);
        return json(200, { ok: true });
      }

      if (kind === "quote" || kind === "store_order") {
        if (action === "assign") {
          await db
            .prepare("UPDATE cn_orders SET assigned_to = ?, updated_at = ? WHERE id = ?")
            .bind(String(body.assignedTo || "").trim().slice(0, 120), now, id)
            .run();
        } else if (action === "archive") {
          await db
            .prepare("UPDATE cn_orders SET archived_at = ?, status = 'archived', updated_at = ? WHERE id = ?")
            .bind(now, now, id)
            .run();
        } else if (action === "restore") {
          await db
            .prepare("UPDATE cn_orders SET archived_at = NULL, status = 'new', updated_at = ? WHERE id = ?")
            .bind(now, id)
            .run();
        }
        await logAudit(db, staff, "order", id, action, `Inbox order ${action}`);
        return json(200, { ok: true });
      }

      if (kind === "message") {
        if (action === "mark-read") {
          await db.prepare("UPDATE cn_messages SET read_at = ? WHERE id = ?").bind(now, id).run();
        } else if (action === "archive") {
          await db.prepare("UPDATE cn_messages SET archived_at = ?, read_at = COALESCE(read_at, ?) WHERE id = ?").bind(now, now, id).run();
        } else if (action === "reply") {
          const replyText = String(body.reply || "").trim().slice(0, 4000);
          if (!replyText) throw new OpsError(400, "Write a reply first.");
          const orig = await db.prepare("SELECT client_id, order_id FROM cn_messages WHERE id = ?").bind(id).first<{ client_id: string | null; order_id: string | null }>();
          if (!orig?.client_id) throw new OpsError(404, "Message client not found.");
          await db
            .prepare(
              `INSERT INTO cn_messages (id, client_id, order_id, direction, channel, sender_email, body, read_at, created_at)
               VALUES (?, ?, ?, 'outbound', 'portal', ?, ?, ?, ?)`,
            )
            .bind(crypto.randomUUID(), orig.client_id, orig.order_id, staff.email, replyText, now, now)
            .run();
          await db.prepare("UPDATE cn_messages SET read_at = ? WHERE id = ?").bind(now, id).run();
          const client = await db.prepare("SELECT name, email FROM cn_clients WHERE id = ?").bind(orig.client_id).first<{ name: string; email: string }>();
          if (client?.email && mailConfigured()) {
            await sendMail({
              to: client.email,
              subject: "New message from Custom Nation",
              text: `Hi ${client.name || "there"},\n\n${replyText}\n\nSign in at https://customnation.co.za/account to view your full conversation.\n\nCustom Nation`,
            }).catch(() => null);
          }
        }
        await logAudit(db, staff, "message", id, action, `Inbox message ${action}`);
        return json(200, { ok: true });
      }

      throw new OpsError(400, "Unknown inbox item type.");
    }

    // 2. ORDERS
    if (path === "/api/operations/orders") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const orders = await readOrdersList(db, {
        status: url.searchParams.get("status") || "all",
        query: url.searchParams.get("q") || "",
      });
      return json(200, { orders, journeySteps: JOURNEY_STEPS });
    }

    const orderMatch = path.match(/^\/api\/operations\/orders\/([A-Za-z0-9_-]{1,80})$/);
    if (orderMatch && orderMatch[1] !== "action") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const detail = await readOrderDetail(db, orderMatch[1]);
      if (!detail) return json(404, { error: "Order not found." });
      return json(200, detail);
    }

    if (path === "/api/operations/orders/action") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readJson(request);
      const action = String(body.action || "");
      const now = new Date().toISOString();

      if (action === "create-order") {
        const clientEmail = String(body.clientEmail || "").trim().toLowerCase();
        if (!clientEmail) throw new OpsError(400, "Enter the client's email address.");
        const res = await createOrderRecord(db, {
          source: (["quote", "store", "configurator", "hotspot", "usa", "brand"].includes(String(body.source))
            ? String(body.source)
            : "quote") as "quote",
          clientName: String(body.clientName || clientEmail),
          clientEmail,
          clientPhone: String(body.clientPhone || ""),
          title: String(body.title || "Custom build quote"),
          notes: String(body.notes || ""),
          totalCents: typeof body.totalCents === "number" ? body.totalCents : null,
          originRegion: (body.originRegion as OriginRegion) || "usa",
          items: Array.isArray(body.items) ? (body.items as Array<{ title: string; quantity?: number; unitPriceCents?: number | null }>) : [],
        });
        await logAudit(db, staff, "order", String(res.order?.id || ""), "create-order", `Created order ${res.order?.reference}`);
        return json(200, { ok: true, order: res.order, invoice: res.invoice });
      }

      const orderId = String(body.orderId || "");
      if (!orderId) throw new OpsError(400, "Select an order first.");
      const existing = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first<Record<string, unknown>>();
      if (!existing) throw new OpsError(404, "Order not found.");
      if (existing.cancelled_at && action !== "archive") throw new OpsError(409, "This order is cancelled, so it can't be changed.");

      if (action === "send-quote") {
        const totalCents = Math.round(Number(body.totalCents ?? existing.total_cents ?? 0));
        if (!Number.isFinite(totalCents) || totalCents <= 0) {
          throw new OpsError(400, "Enter a valid rand total before sending the quote.");
        }
        const notes = body.notes !== undefined ? String(body.notes).slice(0, 4000) : String(existing.notes || "");
        await db
          .prepare("UPDATE cn_orders SET total_cents = ?, notes = ?, status = 'quoted', quoted_at = ?, updated_at = ? WHERE id = ?")
          .bind(totalCents, notes, now, now, orderId)
          .run();

        const docId = crypto.randomUUID();
        const qtNum = `QT-${String(existing.reference)}`;
        await db
          .prepare(
            `INSERT INTO cn_documents (
               id, order_id, client_id, kind, number, title, description, amount_cents, tax_percent, tax_cents,
               status, client_visible, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, 'quote', ?, ?, ?, ?, 0, 0, 'issued', 1, ?, ?, ?)`,
          )
          .bind(docId, orderId, existing.client_id ?? null, qtNum, `Quotation ${qtNum}`, String(existing.title || ""), totalCents, staff.email, now, now)
          .run();

        // Mirror priced status back to legacy workspace quoteRequests if a matching quote exists.
        try {
          const { commitWorkspace } = await import("./workspace-row.ts");
          await commitWorkspace(db, (fresh, control) => {
            const quotes = Array.isArray((fresh as Record<string, unknown>).quoteRequests)
              ? ((fresh as Record<string, unknown>).quoteRequests as Array<Record<string, unknown>>)
              : [];
            const match = quotes.find((q) => String(q.id || "") === orderId || String(q.id || "") === String(existing.legacy_quote_id || ""));
            if (!match) {
              control.skipSave();
              return;
            }
            match.status = "quoted";
            match.total_cents = totalCents;
            match.updated_at = now;
          });
        } catch {
          // Best-effort legacy sync; relational cn_orders is authoritative.
        }

        // Notify client via Cloudflare Email Sending (sales@customnation.co.za) + WhatsApp cn_quote_ready + Slack
        if (existing.client_email && mailConfigured()) {
          await sendMail({
            to: String(existing.client_email),
            subject: `Your Custom Nation quote is ready (${qtNum})`,
            text: `Hi ${String(existing.client_name || "there")},\n\nYour quotation ${qtNum} for ${String(existing.title)} is ready in your client space: ${money(totalCents)}.\n\nSign in at https://customnation.co.za/account to review the terms and accept.\n\nCustom Nation\nsales@customnation.co.za`,
          }).catch(() => null);
        }
        if (existing.client_phone && whatsappQuoteConfigured()) {
          const digits = String(existing.client_phone).replace(/\D/g, "").replace(/^0/, "27");
          await sendWhatsAppQuoteReady(digits, String(existing.client_name || "").split(/\s+/)[0] || "there", String(existing.reference)).catch(() => null);
        }
        if (slackQuotesConfigured()) {
          await postQuotesSlack(`Quote priced & sent: ${String(existing.reference)}`, [
            `Client: ${String(existing.client_name)} (${String(existing.client_email)})`,
            `Total: ${money(totalCents)} · By ${staff.name}`,
          ]).catch(() => null);
        }

        await logAudit(db, staff, "order", orderId, "send-quote", `Sent quote ${qtNum} (${money(totalCents)})`);
        const updated = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
        return json(200, { ok: true, order: updated, quoteDocumentId: docId });
      }

      if (action === "accept-quote" || action === "create-invoice") {
        if (action === "accept-quote" && body.termsAccepted !== true) {
          throw new OpsError(400, "The client must acknowledge the Order & Import Terms before confirming.");
        }
        const totalCents = Math.round(Number(body.totalCents ?? existing.total_cents ?? 0));
        if (!Number.isFinite(totalCents) || totalCents <= 0) {
          throw new OpsError(400, "Set a price on this order before raising an EFT invoice.");
        }
        const settings = await readOperationsSettings(db);
        const taxPct = existing.source === "store" ? 0 : Math.max(0, Number(settings.automation.invoiceTaxPercent || 0));
        const taxCents = Math.round((totalCents * taxPct) / 100);
        const dueDate = invoiceDueDate(settings.automation.invoiceDueDays);
        const live = await currentInvoice(db, orderId);
        if (live) {
          if (live.status === "paid") throw new OpsError(409, `Invoice ${live.number} is already paid. Create a new order for anything extra.`);
          if ((await paidOnDocument(db, String(live.id))) > 0) {
            throw new OpsError(409, `Part of invoice ${live.number} is already paid, so its total can't change. Record a refund first.`);
          }
          if (Number(live.amount_cents) === totalCents && Number(live.tax_cents || 0) === taxCents) {
            throw new OpsError(409, `Invoice ${live.number} is already issued for this amount.`);
          }
          await db.prepare("UPDATE cn_documents SET status = 'void', updated_at = ? WHERE id = ?").bind(now, String(live.id)).run();
        }
        const used = await db.prepare("SELECT COUNT(*) AS n FROM cn_documents WHERE order_id = ? AND kind = 'invoice'").bind(orderId).first<{ n: number }>();
        const version = Number(used?.n || 0) + 1;
        const invId = crypto.randomUUID();
        const invNum = `INV-${String(existing.reference)}${version > 1 ? `-${version}` : ""}`;

        await db
          .prepare(
            `INSERT INTO cn_documents (
               id, order_id, client_id, kind, number, title, description, amount_cents, tax_percent, tax_cents,
               due_date, status, client_visible, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, 'invoice', ?, ?, ?, ?, ?, ?, ?, 'issued', 1, ?, ?, ?)`,
          )
          .bind(
            invId,
            orderId,
            existing.client_id ?? null,
            invNum,
            `EFT Invoice ${invNum}`,
            String(existing.title || ""),
            totalCents,
            taxPct,
            taxCents,
            dueDate,
            staff.email,
            now,
            now,
          )
          .run();

        await db
          .prepare(
            `UPDATE cn_orders
             SET status = 'invoiced',
                 total_cents = ?,
                 accepted_at = COALESCE(accepted_at, ?),
                 terms_accepted_at = COALESCE(terms_accepted_at, ?),
                 terms_version = COALESCE(terms_version, ?),
                 invoiced_at = ?,
                 updated_at = ?
             WHERE id = ?`,
          )
          .bind(totalCents, now, now, String(body.termsVersion || ORDER_TERMS_VERSION), now, now, orderId)
          .run();

        if (existing.client_email && mailConfigured()) {
          const eftLines = settings.eft.accountNumber
            ? [
                "",
                "EFT Banking Details:",
                `Bank: ${settings.eft.bankName}`,
                `Account Name: ${settings.eft.accountName}`,
                `Account Number: ${settings.eft.accountNumber}`,
                `Branch Code: ${settings.eft.branchCode}`,
                `Reference: ${invNum}`,
              ]
            : ["", `Reference: ${invNum}`, "We’ll send our banking details separately. Please don’t pay until you have them."];
          await sendMail({
            to: String(existing.client_email),
            subject: `Custom Nation EFT Invoice ${invNum}`,
            text: [
              `Hi ${String(existing.client_name || "there")},`,
              "",
              `Your EFT invoice ${invNum} for ${String(existing.title)} is ready: ${money(totalCents + taxCents)}.`,
              ...(dueDate ? [`Please pay by: ${dueDate}`] : []),
              ...eftLines,
              "",
              "View your invoice anytime at https://customnation.co.za/account",
              "Custom Nation · sales@customnation.co.za",
            ].join("\n"),
          }).catch(() => null);
        }

        await logAudit(db, staff, "order", orderId, action, `Issued EFT invoice ${invNum}`);
        const order = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
        const invoice = await db.prepare("SELECT * FROM cn_documents WHERE id = ?").bind(invId).first();
        return json(200, { ok: true, order, invoice });
      }

      if (action === "mark-paid") {
        const docId = String(body.documentId || "");
        const doc = docId
          ? await db.prepare("SELECT * FROM cn_documents WHERE id = ?").bind(docId).first<Record<string, unknown>>()
          : await db.prepare("SELECT * FROM cn_documents WHERE order_id = ? AND kind = 'invoice' AND status IN ('issued', 'paid') AND archived_at IS NULL ORDER BY created_at DESC LIMIT 1").bind(orderId).first<Record<string, unknown>>();
        if (!doc || String(doc.order_id) !== orderId || doc.kind !== "invoice" || doc.status === "void") {
          throw new OpsError(400, "Create an EFT invoice before marking this order paid.");
        }
        if (doc.status === "paid") throw new OpsError(409, `Invoice ${doc.number} is already paid.`);
        const dueCents = Number(doc.amount_cents || 0) + Number(doc.tax_cents || 0) - (await paidOnDocument(db, String(doc.id)));
        const amountCents = Math.round(Number(body.amountCents ?? dueCents));
        if (!Number.isFinite(amountCents) || amountCents <= 0) throw new OpsError(400, "Enter the amount that arrived in the bank.");
        if (amountCents > dueCents) throw new OpsError(400, `Only ${money(dueCents)} is still owed on invoice ${doc.number}. Check the amount.`);
        const receiptId = crypto.randomUUID();
        await db
          .prepare("INSERT INTO cn_receipts (id, document_id, order_id, amount_cents, reference, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .bind(receiptId, String(doc.id), orderId, amountCents, String(body.reference || doc.number || ""), staff.email, now)
          .run();
        if (amountCents < dueCents) {
          // Part payment: the invoice stays owed and the journey waits for the rest.
          await db.prepare("UPDATE cn_orders SET updated_at = ? WHERE id = ?").bind(now, orderId).run();
          await logAudit(db, staff, "order", orderId, "part-paid", `Received ${money(amountCents)}; ${money(dueCents - amountCents)} still owed`);
          const partOrder = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
          return json(200, { ok: true, order: partOrder, receiptId, partPaid: true, outstandingCents: dueCents - amountCents });
        }
        await db.prepare("UPDATE cn_documents SET status = 'paid', updated_at = ? WHERE id = ?").bind(now, String(doc.id)).run();
        await db.prepare("UPDATE cn_orders SET status = 'paid', paid_at = ?, updated_at = ? WHERE id = ?").bind(now, now, orderId).run();

        // Automatically open journey if none exists yet
        let journey = await db.prepare("SELECT * FROM cn_order_journeys WHERE order_id = ?").bind(orderId).first<Record<string, unknown>>();
        if (!journey) {
          const jId = crypto.randomUUID();
          const origin: OriginRegion = chosenOrigin(body.originRegion) || chosenOrigin(orderPayload(existing).originRegion) || "usa";
          await db
            .prepare(
              `INSERT INTO cn_order_journeys (id, order_id, client_id, title, origin_region, current_step, checks_json, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, 'ordered', '[]', ?, ?)`,
            )
            .bind(jId, orderId, existing.client_id ?? null, String(existing.title || ""), origin, now, now)
            .run();
          journey = await db.prepare("SELECT * FROM cn_order_journeys WHERE id = ?").bind(jId).first<Record<string, unknown>>();
        }
        await logAudit(db, staff, "order", orderId, "mark-paid", `Marked paid (${money(amountCents)})`);
        const order = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
        return json(200, { ok: true, order, journey, receiptId });
      }

      if (action === "update-journey") {
        const currentStep = String(body.currentStep || "ordered") as JourneyStep;
        if (!JOURNEY_STEPS.some((s) => s.id === currentStep)) throw new OpsError(400, "Choose a valid journey step.");
        const originRegion: OriginRegion = (["usa", "europe", "nz", "local"].includes(String(body.originRegion))
          ? String(body.originRegion)
          : "usa") as OriginRegion;
        const dealerName = String(body.dealerName || "").slice(0, 160);
        const serials = String(body.serials || "").slice(0, 240);
        const note = String(body.note || "").slice(0, 1000);
        assertStepFitsOrigin(currentStep, originRegion);
        const existingJourney = await db
          .prepare("SELECT id, travel_date FROM cn_order_journeys WHERE order_id = ?")
          .bind(orderId)
          .first<{ id: string; travel_date: string }>();
        const journeyId = existingJourney?.id || crypto.randomUUID();

        if (existingJourney) {
          await db
            .prepare(
              `UPDATE cn_order_journeys
               SET origin_region = ?, current_step = ?, dealer_name = ?, serials = ?, note = ?, updated_at = ?
               WHERE id = ?`,
            )
            .bind(originRegion, currentStep, dealerName, serials, note, now, existingJourney.id)
            .run();
        } else {
          await db
            .prepare(
              `INSERT INTO cn_order_journeys (id, order_id, client_id, title, origin_region, current_step, checks_json, dealer_name, serials, note, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?)`,
            )
            .bind(journeyId, orderId, existing.client_id ?? null, String(existing.title || ""), originRegion, currentStep, dealerName, serials, note, now, now)
            .run();
        }

        const nextOrderStatus = currentStep === "collected" ? "completed" : "in_progress";
        await db.prepare("UPDATE cn_orders SET status = ?, updated_at = ? WHERE id = ?").bind(nextOrderStatus, now, orderId).run();

        const stepText = clientJourneyStep(currentStep, originRegion).label;
        const emailTo = String(existing.client_email || "");
        const email: JourneyEmailStatus =
          body.notifyEmail === false
            ? "skipped"
            : await sendJourneyEmail(emailTo, {
                clientName: String(existing.client_name || ""),
                title: String(existing.title || ""),
                reference: String(existing.reference || ""),
                step: currentStep,
                origin: originRegion,
                dealerName,
                serials,
                travelDate: existingJourney?.travel_date || "",
                note,
              });

        const whatsappUrl = buildWhatsAppLink(
          String(existing.client_phone || ""),
          `Hi ${String(existing.client_name || "there")}, update on your Custom Nation order ${String(existing.reference)} (${String(existing.title)}): ${stepText}.${dealerName ? ` Partner dealer: ${dealerName}.` : ""}${note ? ` ${note}` : ""} Track anytime at https://customnation.co.za/account`,
        );
        await logAudit(db, staff, "order", orderId, "update-journey", `Journey moved to ${stepText}`);
        await logAudit(db, staff, "journey", journeyId, "update", `Updated journey to ${stepText}`, { step: currentStep, note, email, emailTo });
        const journey = await db.prepare("SELECT * FROM cn_order_journeys WHERE order_id = ?").bind(orderId).first();
        return json(200, { ok: true, journey, whatsappUrl, email: { status: email, to: emailTo } });
      }

      if (action === "attach-document") {
        const title = String(body.title || "").trim().slice(0, 160);
        if (!title) throw new OpsError(400, "Enter a document title.");
        const kind = ["quote", "invoice", "delivery-note", "saps-271", "other"].includes(String(body.kind))
          ? String(body.kind)
          : "delivery-note";
        const docId = crypto.randomUUID();
        const number = String(body.number || `${kind.toUpperCase()}-${String(existing.reference)}`).slice(0, 60);
        await db
          .prepare(
            `INSERT INTO cn_documents (
               id, order_id, client_id, kind, number, title, description, file_media_id,
               amount_cents, tax_percent, tax_cents, status, client_visible, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 'issued', ?, ?, ?, ?)`,
          )
          .bind(
            docId,
            orderId,
            existing.client_id ?? null,
            kind,
            number,
            title,
            String(body.description || "").slice(0, 1000),
            body.fileMediaId ? String(body.fileMediaId) : null,
            body.clientVisible === false ? 0 : 1,
            staff.email,
            now,
            now,
          )
          .run();
        await logAudit(db, staff, "order", orderId, "attach-document", `Attached ${title} (${kind})`);
        return json(200, { ok: true, documentId: docId });
      }

      if (action === "refund") {
        // Records money already sent back by EFT. It never moves money itself.
        const doc = await currentInvoice(db, orderId);
        const paidCents = doc ? await paidOnDocument(db, String(doc.id)) : 0;
        if (!doc || paidCents <= 0) throw new OpsError(400, "Nothing has been paid on this order, so there is nothing to refund.");
        const amountCents = Math.round(Number(body.amountCents ?? paidCents));
        if (!Number.isFinite(amountCents) || amountCents <= 0) throw new OpsError(400, "Enter the amount you paid back.");
        if (amountCents > paidCents) throw new OpsError(400, `Only ${money(paidCents)} was paid on this order. Check the amount.`);
        await db
          .prepare("INSERT INTO cn_receipts (id, document_id, order_id, amount_cents, reference, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .bind(crypto.randomUUID(), String(doc.id), orderId, -amountCents, String(body.reference || "Refund").slice(0, 120), staff.email, now)
          .run();
        await logAudit(db, staff, "order", orderId, "refund", `Recorded a refund of ${money(amountCents)}`);
        const refunded = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
        return json(200, { ok: true, order: refunded, paidCents: paidCents - amountCents });
      }

      if (action === "cancel-order") {
        if (existing.status === "completed") throw new OpsError(409, "This order was collected, so it can't be cancelled.");
        const paid = await db
          .prepare("SELECT COALESCE(SUM(amount_cents), 0) AS paid FROM cn_receipts WHERE order_id = ?")
          .bind(orderId)
          .first<{ paid: number }>();
        if (Number(paid?.paid || 0) > 0) {
          throw new OpsError(409, `${money(Number(paid?.paid))} has been paid on this order. Pay it back and record the refund, then cancel.`);
        }
        const reason = String(body.reason || "").trim().slice(0, 500);
        if (!(await cancelOrder(db, existing, reason))) throw new OpsError(409, "This order is already cancelled.");
        if (body.notifyEmail !== false && existing.client_email && mailConfigured()) {
          await sendMail({
            to: String(existing.client_email),
            subject: `Your Custom Nation order ${String(existing.reference)} is cancelled`,
            text: [
              `Hi ${String(existing.client_name || "there")},`,
              "",
              `Your order ${String(existing.reference)} (${String(existing.title)}) is cancelled. Please don't pay its invoice.`,
              ...(reason ? ["", reason] : []),
              "",
              "Questions? Reply to this email.",
              "Custom Nation · sales@customnation.co.za",
            ].join("\n"),
          }).catch(() => null);
        }
        await logAudit(db, staff, "order", orderId, "cancel-order", `Cancelled order ${existing.reference}${reason ? `: ${reason}` : ""}`);
        const cancelled = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first();
        return json(200, { ok: true, order: cancelled });
      }

      if (action === "archive") {
        const owed = await currentInvoice(db, orderId);
        if (owed && owed.status === "issued" && !existing.cancelled_at) {
          throw new OpsError(409, `Invoice ${owed.number} is still unpaid, and the client can see it. Cancel the order instead.`);
        }
        await db.prepare("UPDATE cn_orders SET archived_at = ?, status = 'archived', updated_at = ? WHERE id = ?").bind(now, now, orderId).run();
        await logAudit(db, staff, "order", orderId, "archive", `Archived order ${existing.reference}`);
        return json(200, { ok: true });
      }

      throw new OpsError(400, "Unknown order action.");
    }

    // 3. CLIENTS & LICENSING VAULT
    if (path === "/api/operations/clients") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const clients = await readClientsList(db, url.searchParams.get("q") || "");
      return json(200, { clients, isVaultOwner: isLicensingVaultOwner(staff.email) });
    }

    const clientMatch = path.match(/^\/api\/operations\/clients\/([A-Za-z0-9_-]{1,80})$/);
    if (clientMatch && clientMatch[1] !== "action") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const detail = await readClientDetail(db, clientMatch[1]);
      if (!detail) return json(404, { error: "Client not found." });
      return json(200, { ...detail, isVaultOwner: isLicensingVaultOwner(staff.email) });
    }

    if (path === "/api/operations/clients/action") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readJson(request);
      const action = String(body.action || "");
      const now = new Date().toISOString();
      if (action === "save-client") {
        const client = await upsertClient(db, {
          name: String(body.name || ""),
          email: String(body.email || ""),
          phone: String(body.phone || ""),
          notes: String(body.notes || ""),
        });
        await logAudit(db, staff, "client", client.id, "save-client", `Saved client ${client.email}`);
        return json(200, { ok: true, client });
      }
      if (action === "verify-licensing") {
        const fileId = String(body.fileId || "");
        await db
          .prepare("UPDATE cn_licensing_files SET status = 'verified', verified_by = ?, verified_at = ? WHERE id = ?")
          .bind(staff.email, now, fileId)
          .run();
        await logAudit(db, staff, "licensing", fileId, "verify-licensing", "Verified licensing paperwork tick");
        return json(200, { ok: true });
      }
      if (action === "purge-licensing") {
        const clientId = String(body.clientId || "");
        const res = await purgeLicensingFilesOnIssue(db, clientId, staff.email);
        return json(200, { ok: true, ...res });
      }
      if (action === "send-message") {
        const clientId = String(body.clientId || "");
        const text = String(body.body || "").trim().slice(0, 4000);
        if (!clientId) throw new OpsError(400, "Choose a client first.");
        if (!text) throw new OpsError(400, "Write a message first.");
        const client = await db.prepare("SELECT id, name, email FROM cn_clients WHERE id = ?").bind(clientId).first<{ id: string; name: string; email: string }>();
        if (!client) throw new OpsError(404, "Client not found.");
        const msgId = crypto.randomUUID();
        await db
          .prepare(
            `INSERT INTO cn_messages (id, client_id, order_id, direction, channel, sender_email, body, read_at, created_at)
             VALUES (?, ?, ?, 'outbound', 'portal', ?, ?, ?, ?)`,
          )
          .bind(msgId, client.id, body.orderId ? String(body.orderId) : null, staff.email, text, now, now)
          .run();
        if (client.email && mailConfigured()) {
          await sendMail({
            to: client.email,
            subject: "New message from Custom Nation",
            text: `Hi ${client.name || "there"},\n\n${text}\n\nSign in at https://customnation.co.za/account to view your full conversation.\n\nCustom Nation`,
          }).catch(() => null);
        }
        await logAudit(db, staff, "client", client.id, "send-message", `Sent message to ${client.email}`);
        return json(200, { ok: true, id: msgId });
      }
      throw new OpsError(400, "Unknown client action.");
    }

    // 3b. CUSTOMER JOURNEYS
    if (path === "/api/operations/journeys") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const data = await readJourneysList(db, {
        step: url.searchParams.get("step") || "all",
        query: url.searchParams.get("q") || "",
      });
      return json(200, { ...data, journeySteps: JOURNEY_STEPS });
    }

    const journeyMatch = path.match(/^\/api\/operations\/journeys\/([A-Za-z0-9_-]{1,80})$/);
    if (journeyMatch && journeyMatch[1] !== "action") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const detail = await readJourneyDetail(db, journeyMatch[1]);
      if (!detail) return json(404, { error: "Customer journey not found." });
      return json(200, { ...detail, updates: await readJourneyUpdates(db, journeyMatch[1]) });
    }

    if (path === "/api/operations/journeys/action") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readJson(request);
      const action = String(body.action || "");
      const now = new Date().toISOString();

      if (action === "create") {
        const clientId = String(body.clientId || "").trim();
        const title = String(body.title || "").trim().slice(0, 180);
        if (!clientId) throw new OpsError(400, "Choose a client for this journey.");
        if (!title) throw new OpsError(400, "Enter a title for this journey.");
        const client = await db.prepare("SELECT id, name, email, phone FROM cn_clients WHERE id = ?").bind(clientId).first<{ id: string; name: string; email: string; phone: string }>();
        if (!client) throw new OpsError(404, "Client not found.");
        const origin = (["usa", "europe", "nz", "local"].includes(String(body.originRegion || "usa"))
          ? String(body.originRegion || "usa")
          : "usa") as OriginRegion;
        const orderId = body.orderId ? String(body.orderId).trim() : null;
        const id = crypto.randomUUID();
        await db
          .prepare(
            `INSERT INTO cn_order_journeys (
               id, order_id, client_id, title, origin_region, current_step, checks_json,
               dealer_name, serials, travel_date, note, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, 'ordered', '[]', ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            id,
            orderId,
            client.id,
            title,
            origin,
            String(body.dealerName || "").trim().slice(0, 120),
            String(body.serials || "").trim().slice(0, 200),
            String(body.travelDate || "").trim().slice(0, 40),
            String(body.note || "").trim().slice(0, 2000),
            now,
            now,
          )
          .run();
        await logAudit(db, staff, "journey", id, "create", `Opened customer journey "${title}" for ${client.name || client.email}`);
        return json(200, { ok: true, id });
      }

      const journeyId = String(body.journeyId || "");
      if (!journeyId) throw new OpsError(400, "Choose a journey first.");
      const existing = await db.prepare("SELECT * FROM cn_order_journeys WHERE id = ?").bind(journeyId).first<Record<string, unknown>>();
      if (!existing) throw new OpsError(404, "Customer journey not found.");

      if (action === "update") {
        const origin = (["usa", "europe", "nz", "local"].includes(String(body.originRegion || existing.origin_region || "usa"))
          ? String(body.originRegion || existing.origin_region || "usa")
          : "usa") as OriginRegion;
        const step = (JOURNEY_STEPS.some((s) => s.id === body.currentStep)
          ? String(body.currentStep)
          : String(existing.current_step || "ordered")) as JourneyStep;
        assertStepFitsOrigin(step, origin);
        const checks = Array.isArray(body.checks)
          ? body.checks.map((c) => String(c))
          : JSON.parse(String(existing.checks_json || "[]"));
        const dealerName = body.dealerName !== undefined ? String(body.dealerName).trim().slice(0, 120) : String(existing.dealer_name || "");
        const serials = body.serials !== undefined ? String(body.serials).trim().slice(0, 200) : String(existing.serials || "");
        const travelDate = body.travelDate !== undefined ? String(body.travelDate).trim().slice(0, 40) : String(existing.travel_date || "");
        const note = body.note !== undefined ? String(body.note).trim().slice(0, 2000) : String(existing.note || "");

        await db
          .prepare(
            `UPDATE cn_order_journeys
             SET origin_region = ?, current_step = ?, checks_json = ?, dealer_name = ?, serials = ?, travel_date = ?, note = ?, updated_at = ?
             WHERE id = ?`,
          )
          .bind(origin, step, JSON.stringify(checks), dealerName, serials, travelDate, note, now, journeyId)
          .run();

        if (existing.order_id && step === "collected") {
          await db.prepare("UPDATE cn_orders SET status = 'completed', updated_at = ? WHERE id = ?").bind(now, existing.order_id).run();
        }

        const label = clientJourneyStep(step, origin).label;
        const client = existing.client_id
          ? await db.prepare("SELECT name, email, phone FROM cn_clients WHERE id = ?").bind(existing.client_id).first<{ name: string; email: string; phone: string }>()
          : null;
        const emailTo = client?.email || "";
        const email: JourneyEmailStatus =
          body.notifyClient === false
            ? "skipped"
            : await sendJourneyEmail(emailTo, {
                clientName: client?.name || "",
                title: String(existing.title || ""),
                step,
                origin,
                dealerName,
                serials,
                travelDate,
                note,
              });
        const whatsappLink = client?.phone
          ? buildWhatsAppLink(
              client.phone,
              `Hi ${client.name || ""}, quick update from Custom Nation on "${String(existing.title || "your order")}": now at "${label}".${note ? ` ${note}` : ""} Track anytime at https://customnation.co.za/account`,
            )
          : "";
        await logAudit(db, staff, "journey", journeyId, "update", `Updated journey to ${label}`, { step, note, email, emailTo });
        return json(200, { ok: true, stepLabel: label, whatsappLink, email: { status: email, to: emailTo } });
      }

      if (action === "send-purchase-order") {
        const jobId = crypto.randomUUID();
        const poNumber = `PO-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        await db
          .prepare(
            `INSERT INTO cn_outbox_jobs (id, type, order_id, status, payload_json, note, error, created_at, updated_at)
             VALUES (?, 'usa-po', ?, 'queued', ?, ?, '', ?, ?)`,
          )
          .bind(jobId, existing.order_id || null, JSON.stringify({ journeyId, poNumber, title: existing.title }), `USA Purchase Order ${poNumber} for ${String(existing.title || "")}`, now, now)
          .run();
        await db
          .prepare(
            `INSERT INTO cn_documents (
               id, order_id, client_id, kind, number, title, description, serials,
               amount_cents, tax_percent, tax_cents, status, payload_json, client_visible, created_at, updated_at
             ) VALUES (?, ?, ?, 'purchase-order', ?, ?, ?, ?, 0, 0, 0, 'issued', ?, 0, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            existing.order_id || null,
            existing.client_id || null,
            poNumber,
            `USA Purchase Order — ${String(existing.title || "")}`,
            String(body.note || "Queued for USA supplier"),
            String(existing.serials || ""),
            JSON.stringify({ journeyId, jobId }),
            now,
            now,
          )
          .run();
        await logAudit(db, staff, "journey", journeyId, "send-purchase-order", `Queued USA Purchase Order ${poNumber}`);
        return json(200, { ok: true, poNumber, jobId });
      }

      if (action === "archive" || action === "restore") {
        await db
          .prepare("UPDATE cn_order_journeys SET archived_at = ?, updated_at = ? WHERE id = ?")
          .bind(action === "archive" ? now : null, now, journeyId)
          .run();
        await logAudit(db, staff, "journey", journeyId, action, `${action === "archive" ? "Archived" : "Restored"} customer journey`);
        return json(200, { ok: true });
      }

      throw new OpsError(400, "Unknown journey action.");
    }

    // 3c. DOCUMENTS
    if (path === "/api/operations/documents") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const documents = await readDocumentsList(db, {
        kind: url.searchParams.get("kind") || "all",
        status: url.searchParams.get("status") || "all",
        query: url.searchParams.get("q") || "",
      });
      return json(200, { documents });
    }

    const licDownload = path.match(/^\/api\/operations\/licensing\/([A-Za-z0-9_-]{1,80})\/download$/);
    if (licDownload) {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const file = await downloadLicensingFile(db, envObj as { LICENSING_VAULT_KEY?: string; AUTH_SECRET?: string }, licDownload[1], staff.email);
      return new Response(file.bytes, {
        status: 200,
        headers: {
          "content-type": file.contentType,
          "content-disposition": `attachment; filename="${file.originalName.replace(/"/g, "")}"`,
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      });
    }

    // 4. SETTINGS, HEALTH CHECKS & AUDIT LOG
    if (path === "/api/operations/settings") {
      if (request.method === "GET") {
        const settings = await readOperationsSettings(db);
        const outbox = await readOutboxJobs(db);
        const staffEmails = String(envObj.CUSTOM_NATION_ADMIN_EMAILS || "")
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean);
        return json(200, { settings, outbox, staffEmails, isVaultOwner: isLicensingVaultOwner(staff.email) });
      }
      if (request.method === "POST") {
        const body = await readJson(request);
        const settings = await saveOperationsSettings(db, staff, body as Partial<Awaited<ReturnType<typeof readOperationsSettings>>>);
        return json(200, { ok: true, settings });
      }
      return json(405, { error: "Method not allowed." });
    }

    if (path === "/api/operations/health-check") {
      if (request.method !== "POST" && request.method !== "GET") return json(405, { error: "Method not allowed." });
      const parity = await readWorkspaceParity(db).catch(() => null);
      const rigKey = Boolean(String(envObj.RIG_PUBLIC_KEY || "rk_pub_customnation").trim());
      const fdKey = Boolean(String(envObj.FIREARM_DISTRIBUTORS_API_KEY || envObj.FD_API_KEY || "").trim());
      const qboRow = await db
        .prepare("SELECT realm_id, updated_at FROM cn_qbo_tokens LIMIT 1")
        .first<{ realm_id?: string; updated_at?: string }>()
        .catch(() => null);
      const notionSync = await db
        .prepare("SELECT value FROM cn_sync_state WHERE key = 'notion_news_last_sync' LIMIT 1")
        .first<{ value?: string }>()
        .catch(() => null);
      const notionConfigured = Boolean(String(envObj.NOTION_TOKEN || envObj.NOTION_API_KEY || "").trim());
      const [staffAlerts, backupMail] = await Promise.all([
        staffAlertHealth(db).catch(() => ({ status: "error", detail: "Could not read the staff alert record." })),
        backupMailHealth(),
      ]);
      const checks = [
        {
          id: "d1",
          label: "Database & Migration Parity",
          status: parity?.parityOk ? "working" : "error",
          detail: parity
            ? `Relational tables ready (${parity.counts.clients.after} clients, ${parity.counts.orders.after} orders, ${parity.counts.enquiries} enquiries).`
            : "Could not verify database parity.",
        },
        {
          id: "email",
          label: "Email (Cloudflare sales@)",
          status: mailConfigured() ? "working" : "not_configured",
          detail: mailConfigured() ? "Outbound mail configured as sales@customnation.co.za." : "Set EMAIL binding or Hostinger SMTP credentials.",
        },
        { id: "staff_alerts", label: "Staff Alert Emails", ...staffAlerts },
        { id: "backup_mail", label: "Backup Email (Hostinger)", ...backupMail },
        {
          id: "whatsapp_otp",
          label: "WhatsApp Sign-In (sign_up_otp)",
          status: whatsappConfigured() ? "working" : "not_configured",
          detail: whatsappConfigured() ? "Meta Cloud API token, phone ID, and OTP template configured." : "Set WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_OTP_TEMPLATE.",
        },
        {
          id: "whatsapp_quote",
          label: "WhatsApp Quote Notices (cn_quote_ready)",
          status: whatsappQuoteConfigured() ? "working" : "not_configured",
          detail: whatsappQuoteConfigured() ? "Quote-ready WhatsApp template is active." : "Set WHATSAPP_QUOTE_TEMPLATE to enable automatic quote-ready alerts.",
        },
        {
          id: "slack",
          label: "Slack #cn-quotes Alerts",
          status: slackQuotesConfigured() ? "working" : "not_configured",
          detail: slackQuotesConfigured() ? "Webhook active for #cn-quotes." : "Set CN_SLACK_QUOTES_WEBHOOK to enable Slack alerts.",
        },
        {
          id: "quickbooks",
          label: "QuickBooks Online",
          status: qboRow ? "working" : "not_configured",
          detail: qboRow
            ? `Connected${qboRow.realm_id ? ` (company ${qboRow.realm_id})` : ""}${qboRow.updated_at ? ` · last updated ${qboRow.updated_at.slice(0, 10)}` : ""}.`
            : "Not connected yet. Connect QuickBooks Online OAuth in Worker secrets.",
        },
        {
          id: "notion_news",
          label: "Notion News Sync",
          status: notionConfigured || notionSync ? "working" : "not_configured",
          detail: notionSync?.value
            ? `Last sync recorded (${notionSync.value}). Manual CMS edits are protected.`
            : notionConfigured
              ? "Notion API token configured."
              : "Set NOTION_TOKEN to sync news articles from Notion.",
        },
        {
          id: "turnstile",
          label: "Cloudflare Turnstile Bot Check",
          status: turnstileSiteKey() ? "working" : "not_configured",
          detail: turnstileSiteKey() ? "Turnstile keys active on sign-in & forms." : "Waiting for Jonathan to set TURNSTILE_SITE_KEY & TURNSTILE_SECRET_KEY.",
        },
        {
          id: "rig_fd",
          label: "RIG (Tervory AI) & US Distributors Feed",
          status: fdKey ? "working" : rigKey ? "working" : "not_configured",
          detail: fdKey
            ? "RIG and FirearmDistributors API keys connected."
            : "RIG public search active; FirearmDistributors distributor key awaiting entry by Jonathan.",
        },
      ];
      return json(200, { ok: true, checkedAt: new Date().toISOString(), checks, parity });
    }

    if (path === "/api/operations/audit") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const entries = await readAuditLog(db, Number(url.searchParams.get("limit") || 100));
      return json(200, { entries });
    }

    return json(404, { error: "Operations endpoint not found." });
  } catch (err) {
    if (err instanceof OpsError || err instanceof VaultError) {
      return json(err.status, { error: err.message });
    }
    logServerError(path, err);
    return json(500, { error: "Something went wrong saving or loading your data. Please try again." });
  }
}

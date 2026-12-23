/**
 * Shows this site's store orders in Trigger (app.tervory.com/trigger, Store orders), beside anything Trigger itself sells.
 *
 * This site stays the one that invoices, emails and changes an order; Trigger only shows it, so a client never gets
 * two invoices. Runs from the Cron Trigger every 5 minutes: each store order is compared with what Trigger last took,
 * and sent when anything differs. An order Trigger could not take is tried again on the next run.
 *
 * Off until the Worker has the secret TRIGGER_STORE_KEY (Trigger → Store settings → Orders from your own website).
 */
const TRIGGER_URL = "https://app.tervory.com/api/store-orders";
const PER_RUN = 25;

type OrderRow = {
  id: string; reference: string; status: string; client_name: string; client_email: string; client_phone: string; title: string;
  total_cents: number | null; currency: string; archived_at: string | null; cancelled_at: string | null; created_at: string;
  invoice: string | null; invoice_cents: number | null; paid_cents: number | null; items: string | null; sent_body: string | null;
};
type Item = { title: string; quantity: number; unit_price_cents: number | null };

/** The order in Trigger's words. waiting: the team checks it before an invoice exists. */
export function triggerOrder(row: OrderRow) {
  const items = JSON.parse(row.items || "[]") as Item[];
  const paid = Boolean(row.invoice) && Number(row.invoice_cents) > 0 && Number(row.paid_cents) >= Number(row.invoice_cents);
  const closed = Boolean(row.archived_at) || row.status === "archived";
  const status = row.cancelled_at || (closed && !paid) ? "cancelled" : closed || row.status === "completed" ? "done" : row.invoice ? "confirmed" : "waiting";
  const total = Number(row.invoice_cents ?? row.total_cents ?? 0);
  return {
    id: row.id, reference: row.reference, status, paid, fulfilment: "collect",
    name: row.client_name.trim() || row.client_email, email: row.client_email, phone: row.client_phone.slice(0, 40), currency: row.currency,
    items: items.length
      ? items.map((item) => ({ description: item.title.slice(0, 500), quantity: Number(item.quantity), total_cents: Number(item.unit_price_cents ?? 0) * Number(item.quantity) }))
      : [{ description: row.title || "Order", quantity: 1, total_cents: total }],
    total_cents: total, invoice: row.invoice ?? "", path: `/operations?tab=orders&order=${encodeURIComponent(row.id)}`, created_at: row.created_at,
  };
}

/** How many orders Trigger took on this run. */
export async function sendOrdersToTrigger(db: D1Database, key: string | undefined, nowIso = new Date().toISOString(), send: typeof fetch = fetch): Promise<number> {
  if (!key?.trim()) return 0;
  const rows = (await db.prepare(
    `SELECT o.id, o.reference, o.status, o.client_name, o.client_email, o.client_phone, o.title, o.total_cents, o.currency, o.archived_at, o.cancelled_at, o.created_at,
            d.number AS invoice, d.amount_cents AS invoice_cents, t.sent_body,
            (SELECT SUM(r.amount_cents) FROM cn_receipts r WHERE r.document_id = d.id) AS paid_cents,
            (SELECT json_group_array(json_object('title', i.title, 'quantity', i.quantity, 'unit_price_cents', i.unit_price_cents))
               FROM (SELECT * FROM cn_order_items WHERE order_id = o.id ORDER BY sort LIMIT 100) i) AS items
       FROM cn_orders o
       LEFT JOIN cn_documents d ON d.id = (SELECT x.id FROM cn_documents x WHERE x.order_id = o.id AND x.kind = 'invoice' AND x.amount_cents > 0
                                              AND x.status IN ('issued', 'paid') AND x.archived_at IS NULL ORDER BY x.created_at DESC LIMIT 1)
       LEFT JOIN cn_trigger_orders t ON t.order_id = o.id
      WHERE o.source = 'store' ORDER BY o.updated_at DESC LIMIT 300`,
  ).all<OrderRow>()).results ?? [];
  let taken = 0, tried = 0;
  for (const row of rows) {
    const order = triggerOrder(row), body = JSON.stringify(order);
    if (body === row.sent_body) continue;
    if (tried === PER_RUN) break;
    tried += 1;
    const answer = await send(TRIGGER_URL, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
      headers: { authorization: `Bearer ${key.trim()}`, "content-type": "application/json" }, body: JSON.stringify({ ...order, changed_at: nowIso }),
    }).catch(() => null);
    if (answer?.ok) {
      taken += 1;
      await db.prepare(`INSERT INTO cn_trigger_orders (order_id, sent_body, sent_at) VALUES (?, ?, ?)
                        ON CONFLICT(order_id) DO UPDATE SET sent_body = excluded.sent_body, sent_at = excluded.sent_at`).bind(row.id, body, nowIso).run();
      continue;
    }
    console.error(JSON.stringify({ job: "trigger-store", order: row.reference, status: answer?.status ?? "unreachable" }));
    // Trigger is away or refuses the key: every other order would fail the same way. One it finds wrong is skipped.
    if (answer?.status !== 422) break;
  }
  return taken;
}

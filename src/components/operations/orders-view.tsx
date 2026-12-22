import { useCallback, useEffect, useState } from "react";
import { Archive, ArrowUpRight, Ban, CheckCircle2, FileText, MessageCircle, Plus, RefreshCw, Search, Send, Truck, Undo2, User } from "lucide-react";
import { QuoteItems } from "@/components/quote-items";
import { formatStaffError, formatZar, JOURNEY_STEP_OPTIONS, opsFetch, shortDate } from "./operations-helpers";
import { journeyEmailNotice } from "@/lib/order-journey";

type OrderRow = Record<string, any>;

/** Blank means "all of it", which the server works out. A typo must reach the server as an invalid amount, not as blank. */
const typedAmount = (rands: string) => (rands.trim() ? { amountCents: Math.round(Number(rands.replace(/[\sR]/g, "").replace(",", ".")) * 100) || 0 } : {});

export function OrdersView({
  initialOrderId = "",
  onOpenClient,
  onOpenJourney,
}: {
  initialOrderId?: string;
  onOpenClient?: (clientId: string) => void;
  onOpenJourney?: (journeyId: string) => void;
}) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialOrderId);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  // Action form states
  const [quoteRands, setQuoteRands] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [payRef, setPayRef] = useState("");
  const [payRands, setPayRands] = useState("");
  const [originRegion, setOriginRegion] = useState("usa");
  const [journeyStep, setJourneyStep] = useState("ordered");
  const [dealerName, setDealerName] = useState("");
  const [serials, setSerials] = useState("");
  const [journeyNote, setJourneyNote] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docKind, setDocKind] = useState("delivery-note");
  const [showCreate, setShowCreate] = useState(false);
  const [newOrder, setNewOrder] = useState({ clientName: "", clientEmail: "", clientPhone: "", title: "", notes: "" });

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ status: statusFilter, q: query });
      const data = await opsFetch<{ orders: OrderRow[] }>(`/api/operations/orders?${qs}`);
      setOrders(data.orders || []);
      setSelectedId((prev) => {
        if (prev && data.orders.some((o) => o.id === prev)) return prev;
        if (initialOrderId && data.orders.some((o) => o.id === initialOrderId)) return initialOrderId;
        return data.orders[0]?.id || "";
      });
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query, initialOrderId]);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await opsFetch(`/api/operations/orders/${encodeURIComponent(id)}`);
      setDetail(data);
      const o = data.order;
      setQuoteRands(o?.total_cents ? String(Number(o.total_cents) / 100) : "");
      setQuoteNotes(o?.notes || "");
      setPayRands("");
      setPayRef("");
      setOriginRegion(data.journey?.origin_region || "usa");
      setJourneyStep(data.journey?.current_step || "ordered");
      setDealerName(data.journey?.dealer_name || "");
      setSerials(data.journey?.serials || "");
      setJourneyNote(data.journey?.note || "");
    } catch (e) {
      setError(formatStaffError(e));
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (initialOrderId) setSelectedId(initialOrderId);
  }, [initialOrderId]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function runOrderAction(payload: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    setError("");
    setNotice("");
    setWhatsappUrl("");
    try {
      const res = await opsFetch<any>("/api/operations/orders/action", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.whatsappUrl) setWhatsappUrl(res.whatsappUrl);
      const outcome = res.email ? journeyEmailNotice(res.email.status, res.email.to) : { ok: true, text: okMsg };
      if (outcome.ok) setNotice(outcome.text);
      await loadList();
      // After loadList, which clears the error banner.
      if (!outcome.ok) setError(outcome.text);
      if (res.order?.id) {
        setSelectedId(res.order.id);
        await loadDetail(res.order.id);
      } else if (selectedId) {
        await loadDetail(selectedId);
      }
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  const order = detail?.order;
  const invoice = (detail?.documents || []).find((d: any) => d.kind === "invoice" && Number(d.amount_cents) > 0 && ["issued", "paid"].includes(d.status) && !d.archived_at);
  const paidCents = (detail?.receipts || []).filter((r: any) => r.document_id === invoice?.id).reduce((n: number, r: any) => n + Number(r.amount_cents || 0), 0);
  const invoiceCents = invoice ? Number(invoice.amount_cents || 0) + Number(invoice.tax_cents || 0) : 0;
  const owedCents = invoice?.status === "issued" ? invoiceCents - paidCents : 0;
  const cancelled = Boolean(order?.cancelled_at);
  const visibleSteps = originRegion === "local" ? JOURNEY_STEP_OPTIONS.filter((s) => !s.importOnly) : JOURNEY_STEP_OPTIONS;

  return (
    <section className="ops-screen" aria-labelledby="ops-orders-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-orders-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Orders
          </h1>
          <p className="ops-sub">One record per client order: quote → accepted → EFT invoice → paid → import &amp; SAPS journey.</p>
        </div>
        <div className="ops-header-actions">
          <button type="button" className="ops-btn ops-btn-red" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={15} /> New order / quote
          </button>
          <button type="button" className="ops-btn ops-btn-outline" onClick={() => void loadList()} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </header>

      {error ? (
        <div className="ops-banner is-error" role="alert">
          <span>{error}</span>
          <button type="button" className="ops-btn ops-btn-sm" onClick={() => void loadList()}>Retry</button>
        </div>
      ) : null}
      {notice || whatsappUrl ? (
        <div className="ops-banner is-ok" role="status">
          <span>{notice || "Tell the client on WhatsApp instead:"}</span>
          {whatsappUrl ? (
            <a className="ops-btn ops-btn-sm ops-btn-red" href={whatsappUrl} target="_blank" rel="noreferrer">
              <MessageCircle size={14} /> Send update via WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}

      {showCreate ? (
        <form
          className="ops-panel ops-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void runOrderAction({ action: "create-order", source: "quote", ...newOrder }, "Order created.").then(() => {
              setShowCreate(false);
              setNewOrder({ clientName: "", clientEmail: "", clientPhone: "", title: "", notes: "" });
            });
          }}
        >
          <h2 className="ops-panel-title">Create order or manual quote</h2>
          <label className="ops-field"><span>Client name</span><input required value={newOrder.clientName} onChange={(e) => setNewOrder({ ...newOrder, clientName: e.target.value })} /></label>
          <label className="ops-field"><span>Client email</span><input type="email" required value={newOrder.clientEmail} onChange={(e) => setNewOrder({ ...newOrder, clientEmail: e.target.value })} /></label>
          <label className="ops-field"><span>Phone / WhatsApp</span><input value={newOrder.clientPhone} onChange={(e) => setNewOrder({ ...newOrder, clientPhone: e.target.value })} placeholder="082..." /></label>
          <label className="ops-field"><span>Order title</span><input required value={newOrder.title} onChange={(e) => setNewOrder({ ...newOrder, title: e.target.value })} placeholder="e.g. MDT ACC Elite + IBI Carbon Barrel" /></label>
          <label className="ops-field ops-full"><span>Notes</span><textarea rows={2} value={newOrder.notes} onChange={(e) => setNewOrder({ ...newOrder, notes: e.target.value })} /></label>
          <div className="ops-inline-row ops-full">
            <button type="submit" className="ops-btn ops-btn-red" disabled={busy}>Create order</button>
            <button type="button" className="ops-btn ops-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      ) : null}

      <div className="ops-toolbar">
        <div className="ops-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reference, client, serial, or item…" aria-label="Search orders" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="ops-select" aria-label="Filter order stage">
          <option value="all">Active orders</option>
          <option value="new">New</option>
          <option value="quoted">Quoted</option>
          <option value="invoiced">Invoiced (EFT)</option>
          <option value="paid">Paid</option>
          <option value="in_progress">In transit / Licensing</option>
          <option value="completed">Collected</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="ops-split">
        <div className="ops-list-pane">
          {loading ? (
            <p className="ops-muted">Loading orders…</p>
          ) : orders.length === 0 ? (
            <div className="ops-empty">No orders match this filter.</div>
          ) : (
            <ul className="ops-card-list">
              {orders.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    className={`ops-list-card${selectedId === o.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedId(o.id)}
                  >
                    <div className="ops-card-top">
                      <span className="ops-tag">{o.reference}</span>
                      <span className="ops-card-date">{shortDate(o.created_at)}</span>
                    </div>
                    <strong className="ops-card-title">{o.title}</strong>
                    <span className="ops-card-from">{o.client_name} · {o.client_email}</span>
                    <div className="ops-card-foot">
                      <span className="ops-status-chip">{o.cancelled_at ? "cancelled" : o.status}</span>
                      <strong>{formatZar(o.total_cents)}</strong>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ops-detail-pane">
          {!order ? (
            <div className="ops-empty">Choose an order to price, invoice, mark paid, or update its journey.</div>
          ) : (
            <div className="ops-stack">
              <article className="ops-detail-card">
                <div className="ops-detail-head">
                  <div>
                    <span className="ops-tag">{order.reference} · {order.source}</span>
                    <h2>{order.title}</h2>
                    <p className="ops-muted">
                      {order.client_name} · {order.client_email}{order.client_phone ? ` · ${order.client_phone}` : ""}
                    </p>
                  </div>
                  <div className="ops-detail-actions">
                    <span className="ops-status-chip is-lg">{cancelled ? "cancelled" : order.status}</span>
                    {order.client_id && onOpenClient ? (
                      <button type="button" className="ops-btn ops-btn-outline" onClick={() => onOpenClient(order.client_id)}>
                        <User size={14} /> Open Client
                      </button>
                    ) : null}
                    {detail?.journey?.id && onOpenJourney ? (
                      <button type="button" className="ops-btn ops-btn-outline" onClick={() => onOpenJourney(detail.journey.id)}>
                        <Truck size={14} /> Customer Journey <ArrowUpRight size={13} />
                      </button>
                    ) : null}
                    {!cancelled && order.status !== "completed" ? (
                      <button
                        type="button"
                        className="ops-btn ops-btn-outline"
                        disabled={busy}
                        onClick={() => {
                          const reason = window.prompt(`Cancel ${order.reference}? The invoice is voided and ${order.client_email} gets an email. Add a reason for the client (optional):`, "");
                          if (reason !== null) void runOrderAction({ action: "cancel-order", orderId: order.id, reason }, "Order cancelled and the client emailed.");
                        }}
                      >
                        <Ban size={14} /> Cancel order
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline"
                      disabled={busy}
                      onClick={() => void runOrderAction({ action: "archive", orderId: order.id }, "Order archived.")}
                    >
                      <Archive size={14} /> Archive
                    </button>
                  </div>
                </div>
                {cancelled ? <p className="ops-muted">Cancelled on {shortDate(order.cancelled_at)}{order.cancel_reason ? `: ${order.cancel_reason}` : ""}</p> : null}
                {order.source === "store" && order.status === "new" && !cancelled ? (
                  <p className="ops-note-box">Check this order first (licence papers, availability). When you’re happy, press <strong>Issue EFT invoice</strong> and the client is emailed.</p>
                ) : null}
                {order.terms_accepted_at ? (
                  <p className="ops-muted">Terms accepted ({order.terms_version}) on {shortDate(order.terms_accepted_at)}</p>
                ) : null}
                {(() => {
                  let payload: Record<string, any> = {};
                  try {
                    payload = JSON.parse(String(order.payload_json || "{}"));
                  } catch {
                    payload = {};
                  }
                  const hasQuoteItems = Boolean(payload.line_items_json || payload.items_json || payload.build_json || Array.isArray(payload.items) || Array.isArray(payload.lines));
                  const orderItems: any[] = detail?.items || [];
                  const clientMsg = String(payload.message || order.notes || "").trim();
                  if (!hasQuoteItems && !orderItems.length && !clientMsg) return null;
                  return (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--ops-border, #e5e0d6)" }}>
                      {hasQuoteItems ? (
                        <QuoteItems
                          quote={{
                            line_items_json: payload.line_items_json || payload.items_json || (Array.isArray(payload.items || payload.lines) ? JSON.stringify(payload.items || payload.lines) : ""),
                            build_json: payload.build_json || "",
                          }}
                        />
                      ) : null}
                      {orderItems.length ? (
                        <ul className="ops-simple-list" style={{ marginTop: 8 }}>
                          {orderItems.map((it: any) => (
                            <li key={it.id}>
                              <span><strong>{it.quantity || 1}×</strong> {it.title || it.name}{it.sku ? ` (${it.sku})` : ""}</span>
                              <strong>{formatZar(it.line_total_cents ?? it.unit_price_cents)}</strong>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {clientMsg ? (
                        <div className="ops-note-box" style={{ marginTop: 8 }}>
                          <strong>Client note / request details:</strong>
                          <p>{clientMsg}</p>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}
              </article>

              {/* Step 1: Price & Quote / EFT Invoice / Mark Paid */}
              <div className="ops-panel">
                <h3 className="ops-panel-title">1. Quote, EFT Invoice &amp; Payment</h3>
                {invoice ? (
                  <p className="ops-muted">
                    {invoice.number}: {formatZar(invoiceCents)} · received {formatZar(paidCents)}
                    {owedCents > 0 ? ` · ${formatZar(owedCents)} still owed` : ""}
                    {invoice.due_date && owedCents > 0 ? ` · due ${shortDate(invoice.due_date)}` : ""}
                  </p>
                ) : null}
                <div className="ops-form-grid">
                  <label className="ops-field">
                    <span>Total price (ZAR)</span>
                    <input
                      inputMode="decimal"
                      value={quoteRands}
                      onChange={(e) => setQuoteRands(e.target.value)}
                      placeholder="e.g. 38500"
                    />
                  </label>
                  <label className="ops-field">
                    <span>Amount received or paid back (ZAR)</span>
                    <input
                      inputMode="decimal"
                      value={payRands}
                      onChange={(e) => setPayRands(e.target.value)}
                      placeholder={owedCents > 0 ? `Blank = all that is owed (${formatZar(owedCents)})` : "Blank = everything"}
                    />
                  </label>
                  <label className="ops-field">
                    <span>EFT payment reference</span>
                    <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="e.g. FNB-88321" />
                  </label>
                  <label className="ops-field ops-full">
                    <span>Internal / quote notes</span>
                    <textarea rows={2} value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} />
                  </label>
                </div>
                <div className="ops-inline-row" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="ops-btn ops-btn-red"
                    disabled={busy}
                    onClick={() =>
                      void runOrderAction(
                        { action: "send-quote", orderId: order.id, totalCents: Math.round(Number(quoteRands || 0) * 100), notes: quoteNotes },
                        "Quote priced, emailed from sales@customnation.co.za, and WhatsApp/Slack notified.",
                      )
                    }
                  >
                    <Send size={14} /> Price &amp; send quote
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn-outline"
                    disabled={busy}
                    onClick={() =>
                      void runOrderAction(
                        { action: "create-invoice", orderId: order.id, totalCents: Math.round(Number(quoteRands || 0) * 100) },
                        "EFT invoice created and published to the client's portal.",
                      )
                    }
                  >
                    <FileText size={14} /> Issue EFT invoice
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn-outline"
                    disabled={busy || owedCents <= 0}
                    onClick={() =>
                      void runOrderAction(
                        { action: "mark-paid", orderId: order.id, reference: payRef, originRegion, ...typedAmount(payRands) },
                        payRands.trim() && Math.round(Number(payRands) * 100) < owedCents
                          ? "Part payment recorded. The rest is still owed."
                          : "Order marked paid and delivery journey opened.",
                      )
                    }
                  >
                    <CheckCircle2 size={14} /> Record payment
                  </button>
                  {paidCents > 0 ? (
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline"
                      disabled={busy || cancelled}
                      onClick={() => {
                        const amount = payRands.trim() ? formatZar(Math.round(Number(payRands) * 100)) : formatZar(paidCents);
                        if (window.confirm(`Record a refund of ${amount}? This only records it. Pay the client back by EFT first.`)) {
                          void runOrderAction({ action: "refund", orderId: order.id, reference: payRef, ...typedAmount(payRands) }, "Refund recorded.");
                        }
                      }}
                    >
                      <Undo2 size={14} /> Record refund
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Step 2: Delivery & SAPS Journey */}
              <div className="ops-panel">
                <h3 className="ops-panel-title"><Truck size={15} /> 2. Delivery &amp; Licensing Journey</h3>
                <div className="ops-form-grid">
                  <label className="ops-field">
                    <span>Origin</span>
                    <select value={originRegion} onChange={(e) => setOriginRegion(e.target.value)}>
                      <option value="usa">USA (Arizona / Las Vegas FFL)</option>
                      <option value="europe">Europe</option>
                      <option value="nz">New Zealand</option>
                      <option value="local">South Africa (Local)</option>
                    </select>
                  </label>
                  <label className="ops-field">
                    <span>Current step</span>
                    <select value={journeyStep} onChange={(e) => setJourneyStep(e.target.value)}>
                      {visibleSteps.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="ops-field">
                    <span>Partner dealer (SAPS Registry)</span>
                    <input value={dealerName} onChange={(e) => setDealerName(e.target.value)} placeholder="e.g. Swartland Armory" />
                  </label>
                  <label className="ops-field">
                    <span>Serial number(s)</span>
                    <input value={serials} onChange={(e) => setSerials(e.target.value)} placeholder="Serial number" />
                  </label>
                  <label className="ops-field ops-full">
                    <span>Client update note</span>
                    <input value={journeyNote} onChange={(e) => setJourneyNote(e.target.value)} placeholder="Optional message included in the update" />
                  </label>
                </div>
                <div className="ops-inline-row" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="ops-btn ops-btn-red"
                    disabled={busy}
                    onClick={() =>
                      void runOrderAction(
                        {
                          action: "update-journey",
                          orderId: order.id,
                          originRegion,
                          currentStep: journeyStep,
                          dealerName,
                          serials,
                          note: journeyNote,
                          notifyEmail: true,
                        },
                        "Journey updated and client emailed. Use the WhatsApp button above if you also want to message them.",
                      )
                    }
                  >
                    Save step &amp; notify client
                  </button>
                </div>
              </div>

              {/* Step 3: Documents */}
              <div className="ops-panel">
                <h3 className="ops-panel-title"><FileText size={15} /> 3. Attached Documents ({detail?.documents?.length || 0})</h3>
                <ul className="ops-simple-list">
                  {(detail?.documents || []).map((doc: any) => (
                    <li key={doc.id}>
                      <span><strong>{doc.number}</strong> · {doc.title} ({doc.kind})</span>
                      <span>{doc.amount_cents ? formatZar(doc.amount_cents + (doc.tax_cents || 0)) : doc.status}</span>
                    </li>
                  ))}
                </ul>
                <div className="ops-inline-row" style={{ marginTop: 12 }}>
                  <select value={docKind} onChange={(e) => setDocKind(e.target.value)} className="ops-select">
                    <option value="delivery-note">Delivery note</option>
                    <option value="saps-271">SAPS 271</option>
                    <option value="invoice">Invoice</option>
                    <option value="other">Other</option>
                  </select>
                  <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Document title…" className="ops-input" />
                  <button
                    type="button"
                    className="ops-btn ops-btn-outline"
                    disabled={busy || !docTitle.trim()}
                    onClick={() =>
                      void runOrderAction({ action: "attach-document", orderId: order.id, kind: docKind, title: docTitle }, "Document attached to client portal.").then(() => setDocTitle(""))
                    }
                  >
                    Attach to portal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

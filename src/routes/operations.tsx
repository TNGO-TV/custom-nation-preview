import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Check, Crosshair, FileText, Plus, Truck } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { ContentManager } from "@/components/content-manager";
import { checksOf, dateLabel, journeyGuide, money, mutate, stepIndexOf } from "@/lib/workspace";

export const Route = createFileRoute("/operations")({
  head: () => ({ meta: [{ title: "Staff workspace | Custom Nation" }, { name: "robots", content: "noindex" }] }),
  component: OperationsPage,
});

function OperationsPage() {
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/workspace?view=staff");
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Workspace unavailable.");
    setData(json);
  }
  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, []);

  const titles: Record<string, string> = {
    overview: "A CLEARER PICTURE.",
    content: "YOUR WEBSITE CONTENT.",
    quotes: "RIFLE QUOTE REQUESTS.",
    deliveries: "KEEP THE JOURNEY CLEAR.",
    documents: "A RECORD OF EVERY DETAIL.",
    clients: "PERSONAL CONNECTIONS.",
    settings: "AUTOMATION & CONNECTIONS.",
  };

  return (
    <PortalShell staff tab={tab} onTab={(v) => { setTab(v); setNotice(""); }} name={data?.user?.name || "Staff"} email={data?.user?.email || ""}>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <span className="red-line" />
            CUSTOM NATION / {tab.toUpperCase()}
          </div>
          <h1>{titles[tab] || "THE WORKSPACE."}</h1>
          <form action="/auth/staff/sign-out" method="post"><button className="text-link" type="submit">Sign out</button></form>
        </div>
      </div>
      {notice ? <div className="notice success">{notice}</div> : null}
      {error ? <div className="notice error">{error}</div> : null}
      {tab === "overview" && <OverviewTab data={data} onTab={setTab} />}
      {tab === "content" && <ContentManager />}
      {tab === "quotes" && <QuotesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "deliveries" && <DeliveriesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "documents" && <DocumentsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "clients" && <ClientsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "settings" && <SettingsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
    </PortalShell>
  );
}

function OverviewTab({ data, onTab }: any) {
  const quotes = data?.quoteRequests || [];
  const queued = (data?.outbox || []).filter((j: any) => j.status === "queued").length;
  return (
    <>
      <div className="workspace-stats staff-stats">
        <button type="button" onClick={() => onTab("quotes")}>
          <span>QUOTE REQUESTS</span>
          <strong>{String(quotes.length).padStart(2, "0")}</strong>
          <small>Open quotes</small>
        </button>
        <button type="button" onClick={() => onTab("deliveries")}>
          <span>ACTIVE JOURNEYS</span>
          <strong>{String((data?.journeys || []).filter((j: any) => j.status !== "Delivered").length).padStart(2, "0")}</strong>
          <small>Tracking in the client portal</small>
        </button>
        <button type="button" onClick={() => onTab("settings")}>
          <span>AUTOMATION QUEUE</span>
          <strong>{String(queued).padStart(2, "0")}</strong>
          <small>Waiting for QuickBooks / email</small>
        </button>
      </div>
      <div className="notice" style={{ marginTop: 8 }}>
        QuickBooks is not connected yet. Quotes do not create tracking. A journey opens only after the quote is accepted, an invoice is issued, and payment is recorded.
      </div>
    </>
  );
}

function QuotesTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const quotes = data?.quoteRequests || [];
  return (
    <>
      <div className="notice" style={{ marginBottom: 25 }}>
        A request is not an order. Type the ZAR when you are ready to send a quotation — leave it at 0 for Quoted later. Mark <strong>accepted</strong> only after the client agrees. An invoice is created then (skipped at R0.00). Tracking still waits for payment.
      </div>
      {quotes.length ? (
        <div className="staff-list">
          {quotes.map((q: any) => (
            <QuoteRow
              key={q.id}
              quote={q}
              busy={busy}
              setBusy={setBusy}
              reload={reload}
              setNotice={setNotice}
              setError={setError}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Crosshair size={38} />
          <h3>No rifle quote requests yet.</h3>
          <p>When a visitor completes Submit for quote on Build Your Rifle, the request appears here.</p>
        </div>
      )}
    </>
  );
}

function QuoteRow({
  quote: q,
  busy,
  setBusy,
  reload,
  setNotice,
  setError,
}: {
  quote: any;
  busy: boolean;
  setBusy: (v: boolean) => void;
  reload: () => Promise<void>;
  setNotice: (v: string) => void;
  setError: (v: string) => void;
}) {
  const [amount, setAmount] = useState(q.total_cents ? (q.total_cents / 100).toFixed(2) : "");
  let items: { name: string }[] = [];
  try {
    items = JSON.parse(q.line_items_json);
  } catch {
    items = [];
  }
  async function setStatus(status: string, totalCents?: number) {
    setBusy(true);
    try {
      const r = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-status",
          id: q.id,
          status,
          ...(totalCents != null ? { totalCents } : {}),
        }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      await reload();
      setNotice(status === "quoted" ? "Quotation sent to the client portal." : "Quote status updated.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="staff-row" style={{ cursor: "default", flexWrap: "wrap", alignItems: "flex-start" }}>
      <span className="row-icon">
        <Crosshair size={21} />
      </span>
      <span className="row-primary" style={{ flex: "1 1 240px" }}>
        <strong>{q.full_name}</strong>
        <small>
          {q.email} · {q.phone} · {dateLabel(q.created_at)}
        </small>
        <small style={{ display: "block", marginTop: 8 }}>{items.map((i) => i.name).join(" · ") || "Configuration saved"}</small>
      </span>
      <span className="badge">{q.status}</span>
      <strong>{q.total_cents > 0 ? money(q.total_cents) : "Quoted later"}</strong>
      <div className="form-grid" style={{ flex: "1 1 100%", marginTop: 12 }}>
        {q.status === "new" || q.status === "reviewing" || q.status === "quoted" ? (
          <label className="field">
            Quote amount · ZAR
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00 = Quoted later"
            />
          </label>
        ) : null}
        <label className="field">
          Status
          <select
            aria-label="Quote status"
            defaultValue={q.status}
            disabled={busy}
            onChange={(e) => void setStatus(e.target.value)}
          >
            <option value="new">new</option>
            <option value="reviewing">reviewing</option>
            <option value="quoted">quoted</option>
            <option value="accepted">accepted by client</option>
            <option value="closed">closed</option>
          </select>
        </label>
        {q.status === "new" || q.status === "reviewing" ? (
          <button
            className="button red small"
            type="button"
            disabled={busy}
            onClick={() => void setStatus("quoted", Math.round(Number(amount || 0) * 100))}
          >
            Send quotation
          </button>
        ) : null}
      </div>
    </div>
  );
}

function DeliveriesTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const nameOf = (id: string) => data?.clients?.find((c: any) => c.id === id)?.name ?? "Client";
  return (
    <>
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          void (async () => {
            setBusy(true);
            try {
              await mutate({ action: "create-journey", clientId, title });
              setTitle("");
              await reload();
              setNotice("Journey opened. The client can see it in their portal.");
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          })();
        }}
      >
        <label className="field">
          Client
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
            <option value="">Choose a client</option>
            {(data?.clients || []).map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.email}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Journey title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. IBI barrel order" />
        </label>
        <button className="button red small" disabled={busy}>
          <Plus size={16} />
          New journey
        </button>
      </form>
      <div className="staff-list" style={{ marginTop: 28 }}>
        {(data?.journeys || []).map((j: any) => (
          <button className="staff-row" type="button" key={j.id} onClick={() => setEdit(j)}>
            <span className="row-icon">
              <Truck size={21} />
            </span>
            <span className="row-primary">
              <strong>{j.title}</strong>
              <small>
                {nameOf(j.client_id)} · {j.status}
              </small>
            </span>
            <span className="badge">{j.status}</span>
          </button>
        ))}
      </div>
      {edit ? (
        <>
        <section className="form-grid" style={{ marginTop: 24 }}>
          <h3>Update {edit.title}</h3>
          <p className="field-help full">Tick the small sub-steps. The next main step only opens when this one is complete. No air waybills.</p>
          <p className="field-help full">Current: {edit.status}</p>
          {(journeyGuide[stepIndexOf(edit.status)]?.subs || []).map((sub) => {
            const on = checksOf(edit).includes(sub.id);
            return (
              <button
                key={sub.id}
                className={on ? "button red small" : "button outline small"}
                type="button"
                disabled={busy || on}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    try {
                      await mutate({ action: "update-journey", id: edit.id, checkId: sub.id, note: sub.label });
                      await reload();
                      setNotice(`${sub.label} ticked. Client can see it.`);
                    } catch (err) {
                      setError((err as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                {on ? "Done · " : "Tick · "}
                {sub.label}
              </button>
            );
          })}
        </section>
        <form
          className="form-grid"
          style={{ marginTop: 24 }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void (async () => {
              setBusy(true);
              try {
                await mutate({
                  action: "update-journey",
                  id: edit.id,
                  note: f.get("note"),
                  travelDate: f.get("travelDate"),
                  dealerName: f.get("dealerName"),
                  serials: f.get("serials"),
                });
                setEdit(null);
                await reload();
                setNotice("Note published to the client portal.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="field">
            Freight ETA
            <input type="date" name="travelDate" defaultValue={edit.travel_date} />
          </label>
          <label className="field">
            Dealer
            <input name="dealerName" defaultValue={edit.dealer_name} placeholder="Store closest to the client" />
          </label>
          <label className="field full">
            Serial numbers
            <input name="serials" defaultValue={edit.serials} />
          </label>
          <label className="field full">
            Update for the client
            <textarea name="note" required placeholder="What has changed?" />
          </label>
          <button className="button red" disabled={busy}>
            Publish note
          </button>
        </form>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
          <button
            className="button outline small"
            type="button"
            disabled={busy}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  await mutate({ action: "send-purchase-order", journeyId: edit.id });
                  await reload();
                  setNotice("Purchase order queued for the USA team.");
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            Send purchase order to USA
          </button>
        </div>
        <form
          className="form-grid"
          style={{ marginTop: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void (async () => {
              setBusy(true);
              try {
                await mutate({
                  action: "record-usa-invoice",
                  journeyId: edit.id,
                  number: f.get("usaNumber"),
                  serials: f.get("usaSerials"),
                  amountCents: Math.round(Number(f.get("usaAmount") || 0) * 100),
                });
                await reload();
                setNotice("USA invoice and serials saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="field">
            USA invoice number
            <input name="usaNumber" required />
          </label>
          <label className="field">
            Amount · USD/ZAR as on invoice
            <input name="usaAmount" inputMode="decimal" defaultValue="0.00" />
          </label>
          <label className="field full">
            Serial numbers
            <input name="usaSerials" required />
          </label>
          <button className="button red small" disabled={busy}>
            Save USA invoice + serials
          </button>
        </form>
        </>
      ) : null}
    </>
  );
}

function DocumentsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [payId, setPayId] = useState("");
  const receiptsFor = (id: string) => (data?.receipts || []).filter((r: any) => r.document_id === id).reduce((n: number, r: any) => n + r.amount_cents, 0);
  return (
    <>
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void (async () => {
            setBusy(true);
            try {
              await mutate({
                action: "create-document",
                clientId: f.get("clientId"),
                kind: f.get("kind"),
                number: f.get("number"),
                description: f.get("description"),
                amountCents: Math.round(Number(f.get("amount") || 0) * 100),
                taxCents: Math.round(Number(f.get("tax") || 0) * 100),
                dueDate: f.get("dueDate"),
              });
              await reload();
              setNotice("Document published to the client portal.");
              e.currentTarget.reset();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          })();
        }}
      >
        <label className="field">
          Client
          <select name="clientId" required>
            <option value="">Choose a client</option>
            {(data?.clients || []).map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Type
          <select name="kind" defaultValue="quotation">
            <option value="quotation">Quotation</option>
            <option value="invoice">Invoice</option>
            <option value="sap-217">SAPS 217</option>
            <option value="sap-271">SAPS 271</option>
            <option value="sap-350b">SAPS 350B</option>
            <option value="motivation">Motivation letter</option>
            <option value="permit">Permit</option>
            <option value="paperwork-proof">SAPS import proof</option>
          </select>
        </label>
        <label className="field">
          Reference
          <input name="number" required placeholder="Approved document reference" />
        </label>
        <label className="field full">
          Description
          <textarea name="description" required />
        </label>
        <label className="field">
          Amount · ZAR
          <input name="amount" inputMode="decimal" defaultValue="0.00" />
        </label>
        <label className="field">
          Tax · ZAR
          <input name="tax" inputMode="decimal" defaultValue="0.00" />
        </label>
        <label className="field">
          Due date
          <input type="date" name="dueDate" />
        </label>
        <button className="button red" disabled={busy}>
          Publish to portal
        </button>
      </form>
      <div className="staff-documents" style={{ marginTop: 28 }}>
        {(data?.documents || []).map((d: any) => (
          <article className="staff-document" key={d.id}>
            <div className="staff-document-top">
              <span className="row-icon">
                <FileText size={23} />
              </span>
              <div>
                <span className="eyebrow">{d.kind.toUpperCase()}</span>
                <h3>{d.number}</h3>
                <p>{data.clients.find((c: any) => c.id === d.client_id)?.name}</p>
              </div>
              <strong>{money(d.amount_cents + d.tax_cents)}</strong>
            </div>
            {d.kind === "invoice" ? (
              <p className="field-help">
                Paid {money(receiptsFor(d.id))} · Balance {money(Math.max(0, d.amount_cents + d.tax_cents - receiptsFor(d.id)))}
              </p>
            ) : null}
            {d.kind === "invoice" && d.amount_cents + d.tax_cents - receiptsFor(d.id) > 0 ? (
              <button className="button outline small" type="button" onClick={() => setPayId(d.id)}>
                Record payment
              </button>
            ) : null}
          </article>
        ))}
      </div>
      {payId ? (
        <form
          className="form-grid"
          style={{ marginTop: 24 }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void (async () => {
              setBusy(true);
              try {
                await mutate({
                  action: "record-receipt",
                  id: payId,
                  amountCents: Math.round(Number(f.get("amount") || 0) * 100),
                  reference: f.get("reference"),
                });
                setPayId("");
                await reload();
                setNotice("Payment recorded. Tracking starts only if this invoice is paid in full and the quote is accepted.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <h3>Record verified receipt</h3>
          <label className="field">
            Amount · ZAR
            <input name="amount" inputMode="decimal" required />
          </label>
          <label className="field">
            Bank reference
            <input name="reference" required />
          </label>
          <button className="button red" disabled={busy}>
            Record payment
          </button>
        </form>
      ) : null}
    </>
  );
}

function ClientsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [clientId, setClientId] = useState("");
  const [body, setBody] = useState("");
  const client = data?.clients?.find((c: any) => c.id === clientId);
  return (
    <>
      <div className="staff-list">
        {(data?.clients || []).map((c: any) => (
          <button className="staff-row" type="button" key={c.id} onClick={() => setClientId(c.id)}>
            <span className="avatar client-avatar">{c.name[0]}</span>
            <span className="row-primary">
              <strong>{c.name}</strong>
              <small>{c.email}</small>
            </span>
          </button>
        ))}
      </div>
      {client ? (
        <section className="conversation" style={{ marginTop: 24 }}>
          <h3>{client.name}</h3>
          <div className="message-thread">
            {(data.messages || [])
              .filter((m: any) => m.client_id === client.id)
              .map((m: any) => (
                <div className={`message-bubble ${m.direction === "staff" ? "outgoing" : ""}`} key={m.id}>
                  <span>{m.author}</span>
                  <p>{m.body}</p>
                </div>
              ))}
          </div>
          <form
            className="message-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void (async () => {
                setBusy(true);
                try {
                  await mutate({ action: "message", clientId: client.id, body, direction: "staff" });
                  setBody("");
                  await reload();
                  setNotice("Reply added to the client portal.");
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <label className="field">
              Reply
              <textarea value={body} onChange={(e) => setBody(e.target.value)} required />
            </label>
            <button className="button red small" disabled={busy}>
              Add reply <ArrowUpRight size={16} />
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
}

function QuickBooksForm({ data, setNotice, setError, busy, setBusy, reload }: any) {
  const qb = data?.quickbooks || {};
  const [form, setForm] = useState({
    environment: "production",
    company: qb.company || "",
    realmId: qb.realmId || "",
    matchCustomersBy: qb.matchCustomersBy || "email",
    createCustomerIfMissing: qb.createCustomerIfMissing !== false,
    syncEstimateOnQuoted: qb.syncEstimateOnQuoted !== false,
    syncInvoiceOnAccepted: qb.syncInvoiceOnAccepted !== false,
    syncPaymentOnReceipt: !!qb.syncPaymentOnReceipt,
    incomeAccount: qb.incomeAccount || "",
    itemName: qb.itemName || "Custom rifle build",
    taxCode: qb.taxCode || "",
  });
  useEffect(() => {
    if (!data?.quickbooks) return;
    setForm({
      environment: data.quickbooks.environment || "sandbox",
      company: data.quickbooks.company || "",
      realmId: data.quickbooks.realmId || "",
      matchCustomersBy: data.quickbooks.matchCustomersBy || "email",
      createCustomerIfMissing: data.quickbooks.createCustomerIfMissing !== false,
      syncEstimateOnQuoted: data.quickbooks.syncEstimateOnQuoted !== false,
      syncInvoiceOnAccepted: data.quickbooks.syncInvoiceOnAccepted !== false,
      syncPaymentOnReceipt: !!data.quickbooks.syncPaymentOnReceipt,
      incomeAccount: data.quickbooks.incomeAccount || "",
      itemName: data.quickbooks.itemName || "Custom rifle build",
      taxCode: data.quickbooks.taxCode || "",
    });
  }, [data?.quickbooks]);
  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        void (async () => {
          setBusy(true);
          try {
            await mutate({ action: "save-quickbooks", ...form });
            await reload();
            setNotice("QuickBooks settings saved. Still not connected.");
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        })();
      }}
    >
      <label className="field">
        Environment
        <select value="production" disabled>
          <option value="production">Production (live books)</option>
        </select>
      </label>
      <label className="field">
        Company name
        <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="As it appears in QuickBooks" />
      </label>
      <label className="field">
        Realm ID
        <input value={form.realmId} onChange={(e) => setForm({ ...form, realmId: e.target.value })} placeholder="Filled after Intuit Connect" />
      </label>
      <label className="field">
        Currency
        <input value="ZAR" readOnly />
      </label>
      <label className="field">
        Match customers by
        <select value={form.matchCustomersBy} onChange={(e) => setForm({ ...form, matchCustomersBy: e.target.value })}>
          <option value="email">Email</option>
          <option value="name">Display name</option>
        </select>
      </label>
      <label className="field">
        Default item name
        <input value={form.itemName} onChange={(e) => setForm({ ...form, itemName: e.target.value })} />
      </label>
      <label className="field">
        Income account
        <input value={form.incomeAccount} onChange={(e) => setForm({ ...form, incomeAccount: e.target.value })} placeholder="e.g. Sales of goods" />
      </label>
      <label className="field">
        Tax code
        <input value={form.taxCode} onChange={(e) => setForm({ ...form, taxCode: e.target.value })} placeholder="Leave blank until VAT is confirmed" />
      </label>
      <label className="checkbox-label full">
        <input type="checkbox" checked={form.createCustomerIfMissing} onChange={(e) => setForm({ ...form, createCustomerIfMissing: e.target.checked })} />
        Create the QuickBooks customer if the email is new
      </label>
      <label className="checkbox-label full">
        <input type="checkbox" checked={form.syncEstimateOnQuoted} onChange={(e) => setForm({ ...form, syncEstimateOnQuoted: e.target.checked })} />
        Queue an Estimate when a quote is marked quoted
      </label>
      <label className="checkbox-label full">
        <input type="checkbox" checked={form.syncInvoiceOnAccepted} onChange={(e) => setForm({ ...form, syncInvoiceOnAccepted: e.target.checked })} />
        Queue an Invoice when a quote is accepted
      </label>
      <label className="checkbox-label full">
        <input type="checkbox" checked={form.syncPaymentOnReceipt} onChange={(e) => setForm({ ...form, syncPaymentOnReceipt: e.target.checked })} />
        Queue a Payment when staff record a bank receipt (off until you trust the match)
      </label>
      <p className="field-help full">Connect on the live Worker with your Intuit app. This preview will not pretend the company is linked.</p>
      <button className="button red" disabled={busy}>
        Save QuickBooks settings
      </button>
    </form>
  );
}

function SettingsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [terms, setTerms] = useState(data?.terms || "");
  const [auto, setAuto] = useState({
    autoOpenJourneyOnPayment: data?.automation?.autoOpenJourneyOnPayment ?? true,
    autoPaperworkOnPayment: data?.automation?.autoPaperworkOnPayment ?? true,
    autoPublishQuoteDocument: data?.automation?.autoPublishQuoteDocument ?? true,
    autoQueueQuickBooks: data?.automation?.autoQueueQuickBooks ?? true,
    invoiceOnAccepted: data?.automation?.invoiceOnAccepted ?? true,
    invoiceSkipZero: data?.automation?.invoiceSkipZero ?? true,
    invoiceTaxPercent: data?.automation?.invoiceTaxPercent ?? 0,
    invoiceDueDays: data?.automation?.invoiceDueDays ?? 0,
    invoiceQueueQuickBooks: data?.automation?.invoiceQueueQuickBooks ?? false,
    invoiceQueueEmail: data?.automation?.invoiceQueueEmail ?? true,
    notifyUsaOnPaid: data?.automation?.notifyUsaOnPaid ?? true,
    usaEmails: data?.automation?.usaEmails ?? "",
    usaWhatsapp: data?.automation?.usaWhatsapp ?? "",
    usCatalogueKey: data?.automation?.usCatalogueKey ?? "",
  });
  useEffect(() => {
    if (data?.terms) setTerms(data.terms);
    if (data?.automation) setAuto(data.automation);
  }, [data?.terms, data?.automation]);
  return (
    <div className="settings-grid">
      <section className="settings-panel">
        <div className="eyebrow">USA TEAM</div>
        <h3 style={{ marginTop: 12 }}>When a booking is paid</h3>
        <p>Custom Nation is the record. QuickBooks is optional. When a quote is accepted, invoiced and paid, we notify the USA team with the client and the build so they can start the order.</p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              setBusy(true);
              try {
                await mutate({ action: "save-automation", ...auto });
                setNotice("USA team handoff saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.notifyUsaOnPaid !== false} onChange={(e) => setAuto({ ...auto, notifyUsaOnPaid: e.target.checked })} />
            Notify the USA team only after payment is confirmed
          </label>
          <label className="field full">
            USA email addresses
            <input value={auto.usaEmails || ""} onChange={(e) => setAuto({ ...auto, usaEmails: e.target.value })} placeholder="orders@…  (comma if more than one)" />
          </label>
          <label className="field">
            USA WhatsApp
            <input value={auto.usaWhatsapp || ""} onChange={(e) => setAuto({ ...auto, usaWhatsapp: e.target.value })} placeholder="+1 …" />
          </label>
          <p className="field-help full">Email and WhatsApp sit in the queue until those senders are connected. Nothing is marked sent if it did not send.</p>
          <button className="button red">Save USA handoff</button>
        </form>
      </section>
      <section className="settings-panel">
        <div className="eyebrow">OPTIONAL ACCOUNTING</div>
        <h3 style={{ marginTop: 12 }}>Integration settings</h3>
        <div className="connection-row">
          <span>
            <strong>{data?.quickbooks?.company || "No company linked"}</strong>
            <small>Currency locked to ZAR · {data?.quickbooks?.environment || "sandbox"}</small>
          </span>
          <span className={`badge ${data?.quickbooks?.connected ? "" : "warm"}`}>{data?.quickbooks?.connected ? "Connected" : "Not connected"}</span>
        </div>
        <p>
          Production QuickBooks Online (ZAR). Sandbox is not used. Client ID and secret live on the Worker — never in this form. Redirect URI that must be registered at Intuit: <code>https://customnation.co.za/api/quickbooks/callback</code>
        </p>
        <div className="actions" style={{ marginBottom: 18, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a className="button red" href="/api/quickbooks/connect">
            Connect QuickBooks
          </a>
          <button
            className="button outline"
            type="button"
            disabled={busy || !data?.quickbooks?.connected}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  const r = await fetch("/api/quickbooks/disconnect", { method: "POST" });
                  const body = await r.json();
                  if (!r.ok) throw new Error(body.error);
                  await reload();
                  setNotice("QuickBooks disconnected.");
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            Disconnect
          </button>
        </div>
        <QuickBooksForm data={data} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} reload={reload} />
        <button
          className="button outline"
          type="button"
          style={{ marginTop: 16 }}
          disabled={busy}
          onClick={() => {
            void (async () => {
              setBusy(true);
              try {
                await mutate({ action: "process-outbox" });
                await reload();
                setNotice("Queue processed. Blocked items need QuickBooks or email connected — nothing was invented as sent.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          Process automation queue
        </button>
        <div className="staff-list" style={{ marginTop: 20 }}>
          {(data?.outbox || []).slice(0, 12).map((job: any) => (
            <div className="staff-row" key={job.id} style={{ cursor: "default" }}>
              <span className="row-primary">
                <strong>{job.type}</strong>
                <small>{job.error || "Waiting"}</small>
              </span>
              <span className={`badge ${job.status === "queued" ? "warm" : "neutral"}`}>{job.status}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="settings-panel" style={{ marginTop: 25 }}>
        <div className="eyebrow">US PRODUCT LINE</div>
        <h3 style={{ marginTop: 12 }}>API ingest</h3>
        <p>
          The US catalogue posts products to this desk as drafts. Nothing goes public until you publish it under
          Operations → Content → Products. Do not put live prices on the site unless you typed them.
        </p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              setBusy(true);
              try {
                await mutate({ action: "save-automation", ...auto });
                setNotice("US catalogue key saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="field full">
            Shared key
            <input
              type="password"
              autoComplete="off"
              value={auto.usCatalogueKey || ""}
              onChange={(e) => setAuto({ ...auto, usCatalogueKey: e.target.value })}
              placeholder="Given to the US feed only"
            />
          </label>
          <p className="field-help full">
            The US system sends POST /api/catalogue/ingest with header x-us-catalogue-key. Staff then publish each
            product.
          </p>
          <button className="button red" disabled={busy}>
            Save US catalogue key
          </button>
        </form>
      </section>
      <section className="settings-panel" style={{ marginTop: 25 }}>
        <div className="eyebrow">INVOICE TRIGGERS</div>
        <h3 style={{ marginTop: 12 }}>When an invoice is created</h3>
        <p>Invoices are never created from a raw quote. Default: only when staff mark the quote <strong>accepted</strong>, and only if the total is more than R0.00.</p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              setBusy(true);
              try {
                await mutate({ action: "save-automation", ...auto });
                setNotice("Invoice triggers saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.invoiceOnAccepted} onChange={(e) => setAuto({ ...auto, invoiceOnAccepted: e.target.checked })} />
            Create invoice when the quote is accepted
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.invoiceSkipZero} onChange={(e) => setAuto({ ...auto, invoiceSkipZero: e.target.checked })} />
            Do not invoice R0.00 totals (prices still pending)
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.invoiceQueueQuickBooks} onChange={(e) => setAuto({ ...auto, invoiceQueueQuickBooks: e.target.checked })} />
            Queue a QuickBooks Invoice (sends only once Intuit is connected)
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.invoiceQueueEmail} onChange={(e) => setAuto({ ...auto, invoiceQueueEmail: e.target.checked })} />
            Queue an invoice email to the client (sends only once email is connected)
          </label>
          <label className="field">
            Tax %
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={auto.invoiceTaxPercent}
              onChange={(e) => setAuto({ ...auto, invoiceTaxPercent: Number(e.target.value) })}
            />
          </label>
          <label className="field">
            Due in days
            <input
              type="number"
              min="0"
              max="120"
              value={auto.invoiceDueDays}
              onChange={(e) => setAuto({ ...auto, invoiceDueDays: Number(e.target.value) })}
            />
          </label>
          <p className="field-help full">Leave tax at 0 until you confirm VAT. Due days 0 means no due date is written.</p>
          <button className="button red">Save invoice triggers</button>
        </form>
      </section>
      <section className="settings-panel" style={{ marginTop: 25 }}>
        <div className="eyebrow">WHEN A QUOTE ARRIVES</div>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              setBusy(true);
              try {
                await mutate({ action: "save-automation", ...auto });
                setNotice("Automation saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.autoOpenJourneyOnPayment} onChange={(e) => setAuto({ ...auto, autoOpenJourneyOnPayment: e.target.checked })} />
            Open tracking only after accepted quote + paid invoice
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.autoPaperworkOnPayment} onChange={(e) => setAuto({ ...auto, autoPaperworkOnPayment: e.target.checked })} />
            Request motivation / SAPS / ID only on a confirmed paid order
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.autoPublishQuoteDocument} onChange={(e) => setAuto({ ...auto, autoPublishQuoteDocument: e.target.checked })} />
            Publish a quotation to the portal when status is quoted
          </label>
          <label className="checkbox-label full">
            <input type="checkbox" checked={auto.autoQueueQuickBooks} onChange={(e) => setAuto({ ...auto, autoQueueQuickBooks: e.target.checked })} />
            Queue a QuickBooks Estimate (sends only once Intuit is connected)
          </label>
          <button className="button red" disabled={busy}>
            Save automation
          </button>
        </form>
      </section>
      <section className="settings-panel" style={{ marginTop: 25 }}>
        <div className="eyebrow">PUBLIC CONFIGURATOR</div>
        <h3 style={{ marginTop: 12 }}>Terms & conditions</h3>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              setBusy(true);
              try {
                const r = await fetch("/api/quote", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "save-terms", terms }),
                });
                const body = await r.json();
                if (!r.ok) throw new Error(body.error);
                setNotice("Configurator terms saved.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}
        >
          <label className="field full">
            Terms copy
            <textarea value={terms} onChange={(e) => setTerms(e.target.value)} rows={8} required />
          </label>
          <button className="button red" disabled={busy}>
            {busy ? "Saving…" : "Save configurator terms"}
            <Check size={17} />
          </button>
        </form>
      </section>
    </div>
  );
}

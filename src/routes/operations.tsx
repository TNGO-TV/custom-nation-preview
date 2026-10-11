import { useEffect, useState } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { Check, Crosshair, FileText, Plus, Truck, Users } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { ContentManager } from "@/components/content-manager";
import { CpqShell } from "@/components/cpq-shell";
import { CrmShell } from "@/components/crm-shell";
import { checksOf, dateLabel, journeyGuide, money, mutate, stepIndexOf, timeLabel } from "@/lib/workspace";

const OPS_TABS = new Set([
  "overview",
  "content",
  "quotes",
  "configurator",
  "crm",
  "deliveries",
  "documents",
  "clients",
  "settings",
]);

function opsTabFromSearch(searchStr: string) {
  const requested = new URLSearchParams(searchStr).get("tab");
  return requested && OPS_TABS.has(requested) ? requested : "content";
}

export const Route = createFileRoute("/operations")({
  head: () => ({
    meta: [
      { title: "Staff workspace | Custom Nation" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OperationsPage,
});

function OperationsPage() {
  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const [tab, setTab] = useState(() => opsTabFromSearch(searchStr));
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [data, setData] = useState<any>(null);
  const [sessionError, setSessionError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/staff/session", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Staff session unavailable.");
        setUser(body.user);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setSessionError((err as Error).message);
      });
    return () => controller.abort();
  }, []);

  async function load() {
    const response = await fetch("/api/workspace?view=staff", { cache: "no-store" });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Workspace unavailable.");
    setData(json);
  }

  useEffect(() => {
    if (!user) return;
    load().catch((err) => setError((err as Error).message));
  }, [user]);

  const titles: Record<string, string> = {
    overview: "A CLEARER PICTURE.",
    content: "YOUR WEBSITE CONTENT.",
    quotes: "RIFLE QUOTE REQUESTS.",
    configurator: "CONFIGURE THE RIFLE.",
    crm: "CUSTOM NATION CRM.",
    deliveries: "KEEP THE JOURNEY CLEAR.",
    documents: "A RECORD OF EVERY DETAIL.",
    clients: "PERSONAL CONNECTIONS.",
    settings: "AUTOMATION & CONNECTIONS.",
  };

  if (!user) {
    return (
      <PortalShell staff tab="content" onTab={() => {}} name="Staff" email="">
        <div className="workspace-title">
          <div>
            <div className="eyebrow">
              <span className="red-line" />
              CUSTOM NATION / OPERATIONS
            </div>
            <h1>YOUR WEBSITE CONTENT.</h1>
            {sessionError ? (
              <p role="alert">{sessionError} <a href="/auth/staff">Sign in again</a></p>
            ) : (
              <p>Checking your staff session…</p>
            )}
          </div>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell staff tab={tab} onTab={(value) => {
      setNotice("");
      if (value === "sa-usa") {
        window.location.assign("/operations/sa-usa");
        return;
      }
      setTab(value);
      const next = value === "content" ? "/operations" : `/operations?tab=${encodeURIComponent(value)}`;
      window.history.replaceState(null, "", next);
    }} name={user.name} email={user.email}>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <span className="red-line" />
            CUSTOM NATION / {tab === "configurator" ? "BUILD" : tab.toUpperCase()}
          </div>
          <h1>{titles[tab] || "THE WORKSPACE."}</h1>
          <form action="/auth/staff/sign-out" method="post">
            <button className="text-link" type="submit">Sign out</button>
          </form>
        </div>
      </div>
      {notice ? <div className="notice success">{notice}</div> : null}
      {error && tab !== "content" && tab !== "configurator" && tab !== "crm" ? <div className="notice error" role="alert">{error}</div> : null}
      {tab === "overview" && <OverviewTab data={data} onTab={setTab} workspaceError={error} />}
      {tab === "content" && <ContentManager />}
      {tab === "quotes" && <QuotesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "configurator" && <ConfiguratorTab />}
      {tab === "crm" && <CrmShell />}
      {tab === "deliveries" && <DeliveriesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "documents" && <DocumentsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "clients" && <ClientsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "settings" && <SettingsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
    </PortalShell>
  );
}

function ConfiguratorTab() {
  return (
    <>
      <p className="cpq-frame">
        Same screen as Sale. House photo, options, and the rand price. A staff sign-in does not send a shopper quote. Request quote turns on for a signed-in client who has accepted the terms and chosen a stock.
      </p>
      <CpqShell />
    </>
  );
}

function OverviewTab({ data, onTab, workspaceError }: any) {
  const quotes = data?.quoteRequests || [];
  const queued = (data?.outbox || []).filter((job: any) => job.status === "queued").length;
  return (
    <>
      <div className="workspace-stats staff-stats">
        <button type="button" onClick={() => onTab("content")}>
          <span>WEBSITE CONTENT</span>
          <strong>CMS</strong>
          <small>Draft, publish and unpublish pages</small>
        </button>
        <button type="button" onClick={() => onTab("quotes")}>
          <span>QUOTE REQUESTS</span>
          <strong>{String(quotes.length).padStart(2, "0")}</strong>
          <small>Open quotes</small>
        </button>
        <button type="button" onClick={() => onTab("deliveries")}>
          <span>ACTIVE JOURNEYS</span>
          <strong>{String((data?.journeys || []).filter((journey: any) => journey.status !== "Delivered").length).padStart(2, "0")}</strong>
          <small>Tracking in the client portal</small>
        </button>
        <button type="button" onClick={() => onTab("settings")}>
          <span>AUTOMATION QUEUE</span>
          <strong>{String(queued).padStart(2, "0")}</strong>
          <small>Waiting in the queue</small>
        </button>
      </div>
      {workspaceError ? (
        <div className="notice" style={{ marginTop: 8 }}>
          Website content is live. Quote, delivery and client records need the workspace API on this host. Local Vite serves it; the Cloudflare Worker currently returns that those services are not connected.
        </div>
      ) : (
        <div className="notice" style={{ marginTop: 8 }}>
          A journey opens only after the quote is accepted, an invoice is issued, and payment is recorded.
        </div>
      )}
    </>
  );
}

function QuotesTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const quotes = data?.quoteRequests || [];
  return (
    <>
      <div className="notice" style={{ marginBottom: 25 }}>
        A request is not an order. Enter the ZAR when ready, then use <strong>Send to Odoo</strong> to create the Sales quotation (Custom Nation). Leave amount at 0 for Quoted later.
      </div>
      {quotes.length ? (
        <div className="staff-list">
          {quotes.map((quote: any) => (
            <QuoteRow key={quote.id} quote={quote} busy={busy} setBusy={setBusy} reload={reload} setNotice={setNotice} setError={setError} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Crosshair size={38} />
          <h3>No rifle quote requests yet.</h3>
          <p>When a verified client submits a build for quote, the request appears here.</p>
        </div>
      )}
    </>
  );
}

function QuoteRow({
  quote,
  busy,
  setBusy,
  reload,
  setNotice,
  setError,
}: {
  quote: any;
  busy: boolean;
  setBusy: (value: boolean) => void;
  reload: () => Promise<void>;
  setNotice: (value: string) => void;
  setError: (value: string) => void;
}) {
  const [amount, setAmount] = useState(quote.total_cents ? (quote.total_cents / 100).toFixed(2) : "");
  let items: { name?: string; code?: string }[] = [];
  try {
    items = JSON.parse(quote.line_items_json);
  } catch {
    items = [];
  }
  async function setStatus(status: string, totalCents?: number) {
    setBusy(true);
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-status",
          id: quote.id,
          status,
          ...(totalCents != null ? { totalCents } : {}),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      await reload();
      setNotice(status === "quoted" ? "Marked quoted. The client was emailed that their quotation is ready." : "Quote status updated.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="staff-row" style={{ cursor: "default", flexWrap: "wrap", alignItems: "flex-start" }}>
      <span className="row-icon"><Crosshair size={21} /></span>
      <span className="row-primary" style={{ flex: "1 1 240px" }}>
        <strong>{quote.full_name}</strong>
        <small>{quote.email} · {quote.phone} · {dateLabel(quote.created_at)}</small>
        <small style={{ display: "block", marginTop: 8 }}>
          {items
            .map((item) => (item.code ? `${item.name || "Line"} (${item.code})` : item.name))
            .filter(Boolean)
            .join(" · ") || "Configuration saved"}
        </small>
      </span>
      <span className="badge">{quote.status}</span>
      {quote.odoo_sale_order_id || quote.books_sale_order_id ? <span className="badge warm">Sent to Odoo</span> : null}
      <strong>{quote.total_cents > 0 ? money(quote.total_cents) : "Quoted later"}</strong>
      <div className="form-grid" style={{ flex: "1 1 100%", marginTop: 12 }}>
        {quote.status === "new" || quote.status === "reviewing" || quote.status === "quoted" ? (
          <label className="field">
            Quote amount · ZAR
            <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00 = Quoted later" />
          </label>
        ) : null}
        <label className="field">
          Status
          <select
            aria-label="Quote status"
            value={quote.status}
            disabled={busy}
            onChange={(event) => {
              const next = event.target.value;
              const cents = Math.round(Number(amount || 0) * 100);
              void setStatus(next, (next === "quoted" || next === "accepted") && cents > 0 ? cents : undefined);
            }}
          >
            <option value="new">new</option>
            <option value="reviewing">reviewing</option>
            <option value="quoted">quoted</option>
            <option value="accepted">accepted by client</option>
            <option value="closed">closed</option>
          </select>
        </label>
        {quote.status === "new" || quote.status === "reviewing" || quote.status === "quoted" ? (
          quote.odoo_sale_order_id || quote.books_sale_order_id ? (
            <button className="button outline small" type="button" disabled title={`Odoo quotation #${quote.odoo_sale_order_id || quote.books_sale_order_id}`}>
              Sent to Odoo · #{quote.odoo_sale_order_id || quote.books_sale_order_id}
            </button>
          ) : (
            <button
              className="button red small"
              type="button"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  try {
                    const response = await fetch("/api/quote", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "send-to-odoo",
                        id: quote.id,
                        totalCents: Math.round(Number(amount || 0) * 100),
                        markSent: false,
                      }),
                    });
                    const body = await response.json();
                    if (!response.ok) throw new Error(body.error || "Send to Odoo failed.");
                    await reload();
                    const id = body.odoo?.saleOrderId;
                    setNotice(
                      id
                        ? `Sent to Odoo — quotation #${id}`
                        : body.alreadySent
                          ? "Already sent to Odoo."
                          : "Sent to Odoo.",
                    );
                  } catch (err) {
                    setError((err as Error).message);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Send to Odoo
            </button>
          )
        ) : null}
        {quote.status === "new" || quote.status === "reviewing" ? (
          <button className="button outline small" type="button" disabled={busy} onClick={() => void setStatus("quoted", Math.round(Number(amount || 0) * 100))}>
            Mark quoted
          </button>
        ) : null}
        {quote.status !== "closed" ? (
          <button className="button outline small" type="button" disabled={busy} onClick={() => void setStatus("closed")}>
            Deny
          </button>
        ) : null}
        {quote.status === "quoted" || quote.status === "accepted" ? (
          <button className="button dark small" type="button" disabled={busy} onClick={() => void setStatus("accepted")}>
            Accept and open journey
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
  const nameOf = (id: string) => data?.clients?.find((client: any) => client.id === id)?.name ?? "Client";
  return (
    <>
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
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
          <select value={clientId} onChange={(event) => setClientId(event.target.value)} required>
            <option value="">Choose a client</option>
            {(data?.clients || []).map((client: any) => (
              <option key={client.id} value={client.id}>{client.name} · {client.email}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Journey title
          <input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="Journey title" />
        </label>
        <button className="button red small" disabled={busy}><Plus size={16} />New journey</button>
      </form>
      <div className="staff-list" style={{ marginTop: 28 }}>
        {(data?.journeys || []).map((journey: any) => (
          <button className="staff-row" type="button" key={journey.id} onClick={() => setEdit(journey)}>
            <span className="row-icon"><Truck size={21} /></span>
            <span className="row-primary">
              <strong>{journey.title}</strong>
              <small>{nameOf(journey.client_id)} · {journey.status}</small>
            </span>
            <span className="badge">{journey.status}</span>
          </button>
        ))}
      </div>
      {edit ? (
        <>
        <section className="form-grid" style={{ marginTop: 24 }}>
          <h3>Update {edit.title}</h3>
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
                      setNotice(`${sub.label} ticked.`);
                    } catch (err) {
                      setError((err as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                {on ? "Done · " : "Tick · "}{sub.label}
              </button>
            );
          })}
        </section>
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
                  setNotice("Purchase order queued for accounts@customnation.co.za. Process outbox to send.");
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
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void (async () => {
              setBusy(true);
              try {
                await mutate({
                  action: "record-usa-invoice",
                  journeyId: edit.id,
                  number: form.get("usaNumber"),
                  serials: form.get("usaSerials"),
                  amountCents: Math.round(Number(form.get("usaAmount") || 0) * 100),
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
  return (
    <>
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void (async () => {
            setBusy(true);
            try {
              await mutate({
                action: "create-document",
                clientId: form.get("clientId"),
                kind: form.get("kind"),
                number: form.get("number"),
                description: form.get("description"),
                amountCents: Math.round(Number(form.get("amount") || 0) * 100),
                taxCents: Math.round(Number(form.get("tax") || 0) * 100),
                dueDate: form.get("dueDate"),
              });
              await reload();
              setNotice("Document published to the client portal.");
              event.currentTarget.reset();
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
            {(data?.clients || []).map((client: any) => (
              <option key={client.id} value={client.id}>{client.name} · {client.email}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Kind
          <select name="kind" defaultValue="invoice">
            <option value="invoice">Invoice</option>
            <option value="quote">Quote</option>
            <option value="note">Note</option>
          </select>
        </label>
        <label className="field">Number<input name="number" required /></label>
        <label className="field">Amount · ZAR<input name="amount" inputMode="decimal" defaultValue="0.00" /></label>
        <label className="field">Tax · ZAR<input name="tax" inputMode="decimal" defaultValue="0.00" /></label>
        <label className="field">Due date<input type="date" name="dueDate" /></label>
        <label className="field full">Description<input name="description" /></label>
        <button className="button red small" disabled={busy}><Plus size={16} />Publish document</button>
      </form>
      <div className="staff-list" style={{ marginTop: 28 }}>
        {(data?.documents || []).map((document: any) => (
          <div className="staff-row" key={document.id}>
            <span className="row-icon"><FileText size={21} /></span>
            <span className="row-primary">
              <strong>{document.number || document.kind}</strong>
              <small>{document.description} · {dateLabel(document.created_at)}</small>
            </span>
            <strong>{document.amount_cents ? money(document.amount_cents) : "Quoted later"}</strong>
          </div>
        ))}
      </div>
    </>
  );
}

const PAPERWORK_KINDS = [
  { kind: "id", label: "Copy of ID" },
  { kind: "competency", label: "Competency certificate" },
  { kind: "dfo-proof", label: "Proof of DFO submission" },
];

function ClientsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [open, setOpen] = useState("");
  const [reply, setReply] = useState("");
  const clients: any[] = data?.clients || [];
  const messages: any[] = data?.messages || [];
  const paperwork: any[] = data?.paperwork || [];
  const lastMessage = (clientId: string) => messages.filter((m) => m.client_id === clientId).at(-1);
  const sorted = [...clients].sort((a, b) => String(lastMessage(b.id)?.created_at || b.created_at || "").localeCompare(String(lastMessage(a.id)?.created_at || a.created_at || "")));

  async function act(payload: Record<string, unknown>, done: string) {
    setBusy(true);
    try {
      await mutate(payload);
      await reload();
      setNotice(done);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          const formEl = event.currentTarget;
          const form = new FormData(formEl);
          void act(
            { action: "create-client", name: form.get("name"), email: form.get("email"), phone: form.get("phone") },
            "Client added.",
          ).then((ok) => ok && formEl.reset());
        }}
      >
        <label className="field">Name<input name="name" required /></label>
        <label className="field">Email<input type="email" name="email" required /></label>
        <label className="field">Phone<input name="phone" /></label>
        <button className="button red small" disabled={busy}><Plus size={16} />Add client</button>
      </form>
      <div className="staff-list" style={{ marginTop: 28 }}>
        {sorted.map((client: any) => {
          const thread = messages.filter((m) => m.client_id === client.id);
          const last = thread.at(-1);
          const waiting = last?.direction === "client";
          const isOpen = open === client.id;
          return (
            <div key={client.id} style={{ borderBottom: "1px solid rgb(0 0 0 / 0.08)" }}>
              <button
                type="button"
                className="staff-row"
                style={{ width: "100%", textAlign: "left", background: "none", border: 0, cursor: "pointer" }}
                onClick={() => { setOpen(isOpen ? "" : client.id); setReply(""); }}
                aria-expanded={isOpen}
              >
                <span className="row-icon"><Users size={21} /></span>
                <span className="row-primary">
                  <strong>{client.name}</strong>
                  <small>
                    {client.email} · {client.phone ? `+${String(client.phone).replace(/^\+/, "")}` : "No phone"}
                    {client.city ? ` · ${client.city}` : ""} · {thread.length} message{thread.length === 1 ? "" : "s"}
                  </small>
                </span>
                <span className={`badge ${client.email_verified ? "" : "warm"}`}>{client.email_verified ? "verified" : "not signed up"}</span>
                {waiting ? <span className="badge warm">needs reply</span> : null}
              </button>
              {isOpen ? (
                <div style={{ padding: "8px 0 24px 52px", display: "grid", gap: 18 }}>
                  <div>
                    <strong style={{ display: "block", marginBottom: 8 }}>Sensitive docs</strong>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      {PAPERWORK_KINDS.map((item) => {
                        const done = paperwork.some((p) => p.client_id === client.id && p.kind === item.kind && p.status === "received");
                        return (
                          <button
                            key={item.kind}
                            type="button"
                            className={`button small ${done ? "" : "red"}`}
                            disabled={busy || done}
                            onClick={() => void act({ action: "mark-paperwork", clientId: client.id, kind: item.kind }, `${item.label} marked as received.`)}
                          >
                            {done ? `${item.label} ✓` : `Mark ${item.label} received`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="message-thread">
                    {thread.length ? (
                      thread.map((m: any) => (
                        <div className={`message-bubble ${m.direction === "staff" ? "outgoing" : ""}`} key={m.id}>
                          <span>{m.author}</span>
                          <p>{m.body}</p>
                          <small>{timeLabel(m.created_at)} SAST</small>
                        </div>
                      ))
                    ) : (
                      <p className="conversation-empty">No messages yet.</p>
                    )}
                  </div>
                  <form
                    className="message-composer"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!reply.trim()) return;
                      void act({ action: "message", clientId: client.id, body: reply }, "Reply sent. The client was emailed.").then((ok) => ok && setReply(""));
                    }}
                  >
                    <label className="field">
                      Reply to {client.name.split(" ")[0]}
                      <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={3000} required />
                    </label>
                    <div>
                      <span>They see it in their client space and get an email.</span>
                      <button className="button red small" disabled={busy}>Send reply</button>
                    </div>
                  </form>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}


function SettingsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
  const [terms, setTerms] = useState(data?.terms || "");
  const [auto, setAuto] = useState({
    autoOpenJourneyOnPayment: data?.automation?.autoOpenJourneyOnPayment ?? true,
    autoPaperworkOnPayment: data?.automation?.autoPaperworkOnPayment ?? true,
    autoPublishQuoteDocument: data?.automation?.autoPublishQuoteDocument ?? true,
    // Legacy queue flag kept in workspace storage; UI is Odoo Send.
    autoQueueOdoo: data?.automation?.autoQueueOdoo ?? data?.automation?.autoQueueQuickBooks ?? false,
    invoiceOnAccepted: data?.automation?.invoiceOnAccepted ?? true,
    invoiceSkipZero: data?.automation?.invoiceSkipZero ?? true,
    invoiceTaxPercent: data?.automation?.invoiceTaxPercent ?? 0,
    invoiceDueDays: data?.automation?.invoiceDueDays ?? 0,
    invoiceQueueOdoo: data?.automation?.invoiceQueueOdoo ?? data?.automation?.invoiceQueueQuickBooks ?? false,
    invoiceQueueEmail: data?.automation?.invoiceQueueEmail ?? true,
    notifyUsaOnPaid: data?.automation?.notifyUsaOnPaid ?? true,
    usaEmails: data?.automation?.usaEmails ?? "",
    usaWhatsapp: data?.automation?.usaWhatsapp ?? "",
    usCatalogueKey: data?.automation?.usCatalogueKey ?? "",
  });
  useEffect(() => {
    if (data?.terms) setTerms(data.terms);
    if (data?.automation) {
      const a = data.automation;
      setAuto({
        autoOpenJourneyOnPayment: a.autoOpenJourneyOnPayment ?? true,
        autoPaperworkOnPayment: a.autoPaperworkOnPayment ?? true,
        autoPublishQuoteDocument: a.autoPublishQuoteDocument ?? true,
        autoQueueOdoo: a.autoQueueOdoo ?? a.autoQueueQuickBooks ?? false,
        invoiceOnAccepted: a.invoiceOnAccepted ?? true,
        invoiceSkipZero: a.invoiceSkipZero ?? true,
        invoiceTaxPercent: a.invoiceTaxPercent ?? 0,
        invoiceDueDays: a.invoiceDueDays ?? 0,
        invoiceQueueOdoo: a.invoiceQueueOdoo ?? a.invoiceQueueQuickBooks ?? false,
        invoiceQueueEmail: a.invoiceQueueEmail ?? true,
        notifyUsaOnPaid: a.notifyUsaOnPaid ?? true,
        usaEmails: a.usaEmails ?? "",
        usaWhatsapp: a.usaWhatsapp ?? "",
        usCatalogueKey: a.usCatalogueKey ?? "",
      });
    }
  }, [data?.terms, data?.automation]);
  return (
    <div className="settings-grid">
      <section className="settings-panel">
        <div className="eyebrow">USA TEAM</div>
        <h3 style={{ marginTop: 12 }}>When a booking is paid</h3>
        <p>Custom Nation is the record. When a quote is accepted, invoiced and paid, we notify the USA team with the client and the build so they can start the order.</p>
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
            <input value={auto.usaEmails || ""} onChange={(e) => setAuto({ ...auto, usaEmails: e.target.value })} placeholder="accounts@customnation.co.za" />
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
        <div className="eyebrow">ACCOUNTING</div>
        <h3 style={{ marginTop: 12 }}>Odoo Sales</h3>
        <p>
          Quotes use <strong>Send to Odoo</strong> (Custom Nation company only) to create a Sales quotation from the Product Matrix.
          Staff stay on customnation.co.za — never open back-office hosts from this desk.
        </p>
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
                setNotice("Queue processed. Blocked items need email connected — nothing was invented as sent.");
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
          <p className="field-help full">
            Leave tax at 0 until you confirm VAT. Due days 0 means no due date is written.
            Books sync for quotes is <strong>Send to Odoo</strong> (Sales quotation) — not a separate invoice queue.
          </p>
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
            <input
              type="checkbox"
              checked={!!auto.autoQueueOdoo}
              onChange={(e) => setAuto({ ...auto, autoQueueOdoo: e.target.checked })}
            />
            Auto-queue Send to Odoo when a quote is marked quoted
          </label>
          <p className="field-help full">
            Queued jobs run from Settings → Process automation queue. Creates a Custom Nation Sales quotation (same as the Quotes button).
          </p>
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
                await mutate({ action: "save-terms", terms });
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
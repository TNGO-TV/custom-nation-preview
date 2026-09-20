import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Crosshair, FileText, Plus, Truck, Users } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { ContentManager } from "@/components/content-manager";
import { checksOf, dateLabel, journeyGuide, money, mutate, stepIndexOf } from "@/lib/workspace";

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
  const [tab, setTab] = useState("content");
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
    <PortalShell staff tab={tab} onTab={(value) => { setTab(value); setNotice(""); }} name={user.name} email={user.email}>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <span className="red-line" />
            CUSTOM NATION / {tab.toUpperCase()}
          </div>
          <h1>{titles[tab] || "THE WORKSPACE."}</h1>
          <form action="/auth/staff/sign-out" method="post">
            <button className="text-link" type="submit">Sign out</button>
          </form>
        </div>
      </div>
      {notice ? <div className="notice success">{notice}</div> : null}
      {error && tab !== "content" ? <div className="notice error" role="alert">{error}</div> : null}
      {tab === "overview" && <OverviewTab data={data} onTab={setTab} workspaceError={error} />}
      {tab === "content" && <ContentManager />}
      {tab === "quotes" && <QuotesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "deliveries" && <DeliveriesTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "documents" && <DocumentsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "clients" && <ClientsTab data={data} reload={load} setNotice={setNotice} setError={setError} busy={busy} setBusy={setBusy} />}
      {tab === "settings" && <SettingsTab error={error} data={data} />}
    </PortalShell>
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
          <small>Waiting for QuickBooks / email</small>
        </button>
      </div>
      {workspaceError ? (
        <div className="notice" style={{ marginTop: 8 }}>
          Website content is live. Quote, delivery and client records need the workspace API on this host. Local Vite serves it; the Cloudflare Worker currently returns that those services are not connected.
        </div>
      ) : (
        <div className="notice" style={{ marginTop: 8 }}>
          QuickBooks is not connected yet. A journey opens only after the quote is accepted, an invoice is issued, and payment is recorded.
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
        A request is not an order. Enter the ZAR when you are ready to send a quotation — leave it at 0 for Quoted later.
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
  let items: { name: string }[] = [];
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
      setNotice(status === "quoted" ? "Marked quoted in Operations. QuickBooks is a separate button." : "Quote status updated.");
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
        <small style={{ display: "block", marginTop: 8 }}>{items.map((item) => item.name).join(" · ") || "Configuration saved"}</small>
      </span>
      <span className="badge">{quote.status}</span>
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
          <select aria-label="Quote status" defaultValue={quote.status} disabled={busy} onChange={(event) => void setStatus(event.target.value)}>
            <option value="new">new</option>
            <option value="reviewing">reviewing</option>
            <option value="quoted">quoted</option>
            <option value="accepted">accepted by client</option>
            <option value="closed">closed</option>
          </select>
        </label>
        {quote.status === "new" || quote.status === "reviewing" ? (
          <button className="button red small" type="button" disabled={busy} onClick={() => void setStatus("quoted", Math.round(Number(amount || 0) * 100))}>
            Send quotation
          </button>
        ) : null}
        {quote.status !== "closed" && quote.status !== "sent-qb" ? (
          <button className="button outline small" type="button" disabled={busy} onClick={() => void setStatus("closed")}>
            Deny
          </button>
        ) : null}
        {quote.status === "quoted" || quote.status === "accepted" ? (
          <button className="button dark small" type="button" disabled={busy} onClick={() => void setStatus("accepted")}>
            Accept and open journey
          </button>
        ) : null}
        {quote.status !== "closed" && quote.status !== "sent-qb" ? (
          <button className="button outline small" type="button" disabled={busy} onClick={() => {
            void (async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/quote", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "send-to-quickbooks", id: quote.id }),
                });
                const body = await response.json();
                if (!response.ok) throw new Error(body.error);
                await reload();
                setNotice("Sent to QuickBooks as an estimate.");
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            })();
          }}>
            Send to QuickBooks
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

function ClientsTab({ data, reload, setNotice, setError, busy, setBusy }: any) {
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
                action: "create-client",
                name: form.get("name"),
                email: form.get("email"),
                phone: form.get("phone"),
              });
              await reload();
              setNotice("Client added.");
              event.currentTarget.reset();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          })();
        }}
      >
        <label className="field">Name<input name="name" required /></label>
        <label className="field">Email<input type="email" name="email" required /></label>
        <label className="field">Phone<input name="phone" /></label>
        <button className="button red small" disabled={busy}><Plus size={16} />Add client</button>
      </form>
      <div className="staff-list" style={{ marginTop: 28 }}>
        {(data?.clients || []).map((client: any) => (
          <div className="staff-row" key={client.id}>
            <span className="row-icon"><Users size={21} /></span>
            <span className="row-primary">
              <strong>{client.name}</strong>
              <small>{client.email} · {client.phone || "No phone"}</small>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function SettingsTab({ error, data }: { error: string; data: any }) {
  const workspaceOk = Boolean(data) && !error;
  const quotes = data?.quoteRequests?.length ?? 0;
  const outbox = data?.outbox?.length ?? 0;
  const qbo = data?.quickbooks;
  const qboLabel = !qbo?.connected
    ? "not connected"
    : qbo.expired
      ? "connected — login expired, reconnect"
      : "connected";
  return (
    <section className="settings-panel">
      <h2>Connections</h2>
      <p>Google staff sign-in and the editorial CMS are connected on this host.</p>
      {workspaceOk ? (
        <>
          <p>
            Live workspace storage is on this Worker — {quotes} quote request{quotes === 1 ? "" : "s"}, {outbox} outbox
            item{outbox === 1 ? "" : "s"}.
          </p>
          <p>QuickBooks is {qboLabel}. Sandbox is fine if that is what was configured.</p>
          <p><a className="button red small" href="/auth/quickbooks">{qbo?.connected ? "Reconnect QuickBooks" : "Connect QuickBooks"}</a></p>
        </>
      ) : (
        <>
          <p><a className="button red small" href="/auth/quickbooks">Connect QuickBooks</a></p>
          <p role="alert">
            Workspace API did not load on this host. {error || "Sign in again, then reopen Settings."}
          </p>
        </>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, FileText, FolderUp, MessagesSquare, RefreshCw, Truck } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { DeliveryCard } from "@/components/delivery-card";
import { dateLabel, money, mutate, timeLabel } from "@/lib/workspace";

function JourneyTabs({
  journeys,
  current,
  onPick,
}: {
  journeys: any[];
  current: string;
  onPick: (id: string) => void;
}) {
  if (journeys.length < 2) return null;
  return (
    <div className="order-tabs" role="tablist" aria-label="Your orders">
      {journeys.map((j, i) => (
        <button
          key={j.id}
          type="button"
          role="tab"
          aria-selected={j.id === current}
          className={j.id === current ? "selected" : ""}
          onClick={() => onPick(j.id)}
        >
          <small>ORDER {String(i + 1).padStart(2, "0")}</small>
          <strong>{j.title}</strong>
        </button>
      ))}
    </div>
  );
}

export function ClientPortal() {
  const [email, setEmail] = useState("client@customnation.co.za");
  const [lookup, setLookup] = useState("client@customnation.co.za");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [body, setBody] = useState("");
  const [paperTitle, setPaperTitle] = useState("");
  const [paperKind, setPaperKind] = useState("motivation");
  const [paperNote, setPaperNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [journeyTab, setJourneyTab] = useState("");

  async function load(nextEmail = lookup) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/workspace?email=${encodeURIComponent(nextEmail)}`);
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Could not open your space.");
      setData(json);
    } catch (e) {
      setError((e as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  if (!data) {
    return (
      <PortalShell tab="overview" onTab={() => {}}>
        <div className="workspace-title">
          <div className="eyebrow">YOUR PRIVATE SPACE</div>
          <h1>OPEN YOUR PORTAL.</h1>
          <p>Use the email from your quote request. Staff open the space after your first quote.</p>
        </div>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setLookup(email);
            void load(email);
          }}
        >
          <label className="field">
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button className="button red" type="submit">
            Open my space
          </button>
        </form>
        {loading ? <div className="loading-panel">Opening your workspace…</div> : null}
        {error ? (
          <div className="notice error" role="alert">
            {error}
            <button className="text-link" type="button" onClick={() => void load(email)}>
              Try again <RefreshCw size={16} />
            </button>
          </div>
        ) : null}
      </PortalShell>
    );
  }

  const outstanding = data.documents
    .filter((d: any) => d.kind === "invoice" && d.status === "issued")
    .reduce((n: number, d: any) => n + d.amount_cents + d.tax_cents, 0);
  const latest = data.journeys[0];
  const activeJourney = data.journeys.find((j: any) => j.id === journeyTab) || latest;
  const hasId = (data.paperwork || []).some((p: any) => p.kind === "id" && p.status === "received");
  const hasCompetency = (data.paperwork || []).some((p: any) => p.kind === "competency" && p.status === "received");
  const hasDfo = (data.paperwork || []).some((p: any) => p.kind === "dfo-proof" && p.status === "received");
  const docsReady = hasId && hasCompetency;
  const titles: Record<string, string> = {
    overview: "WELCOME BACK.",
    deliveries: "YOUR JOURNEY.",
    documents: "EVERYTHING, TOGETHER.",
    paperwork: "SENSITIVE DOCS.",
    messages: "A DIRECT CONVERSATION.",
  };

  async function send() {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await mutate({ action: "message", clientId: data.user.id, body, direction: "client" });
      setBody("");
      setNotice("Message added to your conversation.");
      await load(data.user.email);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addRequired(kind: string, title: string, file: File | null) {
    setBusy(true);
    try {
      await mutate({
        action: "add-paperwork",
        clientId: data.user.id,
        title,
        kind,
        note: file ? file.name : "",
        filename: file ? file.name : "",
        status: "received",
      });
      setNotice(`${title} received. Missing required documents delay the import.`);
      await load(data.user.email);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalShell tab={tab} onTab={setTab} name={data.user.name} email={data.user.email}>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <span className="red-line" />
            {tab === "overview" ? "YOUR PRIVATE CLIENT SPACE" : tab.toUpperCase()}
          </div>
          <h1>{titles[tab]}</h1>
          <p>
            {tab === "overview"
              ? "A clear view of your journey. Every detail in its place."
              : tab === "deliveries"
                ? "Follow each milestone and see the latest from the team."
                : tab === "documents"
                  ? "Your quotations and invoices."
                  : tab === "paperwork"
                    ? "Sensitive docs here. ID, competency and proof of submissions will be stored."
                    : "Your messages stay with your client record."}
          </p>
        </div>
      </div>
      {(error || notice) && (
        <div className={`notice ${error ? "error" : "success"}`} role="status" style={{ marginBottom: 24 }}>
          {error || notice}
        </div>
      )}
      {(() => {
        const waitingQuote = (data.quoteRequests || []).find((q: any) => q.status === "quoted");
        const unpaid = (data.documents || []).find((d: any) => d.kind === "invoice" && d.status === "issued" && d.amount_cents + d.tax_cents > 0);
        const paid = unpaid
          ? (data.receipts || []).filter((r: any) => r.document_id === unpaid.id).reduce((n: number, r: any) => n + r.amount_cents, 0) >= unpaid.amount_cents + unpaid.tax_cents
          : false;
        if (waitingQuote) {
          return (
            <div className="notice" role="status" style={{ marginBottom: 24 }}>
              Your quotation is ready. Accept it under Documents. Nothing is ordered until you accept, an invoice is issued, and payment is recorded.
              <button className="text-link" type="button" onClick={() => setTab("documents")}>
                Open documents
              </button>
            </div>
          );
        }
        if (unpaid && !paid && !activeJourney) {
          return (
            <div className="notice" role="status" style={{ marginBottom: 24 }}>
              Invoice {unpaid.number} is issued. Tracking opens only after this invoice is paid in full.
              <button className="text-link" type="button" onClick={() => setTab("documents")}>
                View invoice
              </button>
            </div>
          );
        }
        if (!activeJourney) {
          return (
            <div className="notice" role="status" style={{ marginBottom: 24 }}>
              No tracking yet. The ten steps open after your quote is accepted, the invoice is sent, and payment is received.
            </div>
          );
        }
        return null;
      })()}
      {!docsReady && activeJourney ? (
        <div className="notice error" role="alert" style={{ marginBottom: 24 }}>
          Copy of ID and competency certificate (for this firearm class) are required. Until both are in, the import waits. That delay is yours.
          <button className="text-link" type="button" onClick={() => setTab("paperwork")}>
            Upload now
          </button>
        </div>
      ) : null}
      {tab === "overview" && (
        <>
          <div className="workspace-stats">
            <button type="button" onClick={() => setTab("deliveries")}>
              <span>
                ACTIVE JOURNEYS
                <Truck size={17} />
              </span>
              <strong>{String(data.journeys.filter((j: any) => j.status !== "Delivered").length).padStart(2, "0")}</strong>
              <small>
                View your progress <ArrowUpRight size={14} />
              </small>
            </button>
            <button type="button" onClick={() => setTab("documents")}>
              <span>
                DOCUMENTS
                <FileText size={17} />
              </span>
              <strong>{String(data.documents.length).padStart(2, "0")}</strong>
              <small>Your private document library</small>
            </button>
            <button type="button" onClick={() => setTab("paperwork")}>
              <span>
                SENSITIVE DOCS
                <FolderUp size={17} />
              </span>
              <strong>{String((data.paperwork || []).length).padStart(2, "0")}</strong>
              <small>Letters and submissions</small>
            </button>
          </div>
          <div className="overview-grid">
            <section>
              <div className="subheading">
                <h3>{data.journeys.length > 1 ? "Your orders" : "Your latest journey"}</h3>
                <button className="text-link" type="button" onClick={() => setTab("deliveries")}>
                  View all <ArrowRight size={16} />
                </button>
              </div>
              <JourneyTabs journeys={data.journeys} current={activeJourney?.id || ""} onPick={setJourneyTab} />
              {activeJourney ? (
                <DeliveryCard journey={activeJourney} updates={data.updates} documents={data.documents} onUpload={(kind, title, file) => void addRequired(kind, title, file)} />
              ) : (
                <DeliveryCard documents={data.documents} />
              )}
            </section>
            <aside>
              <div className="quick-links">
                <button type="button" onClick={() => setTab("documents")}>
                  <FileText />
                  <span>
                    <strong>Your documents</strong>
                    <small>Quotations & invoices</small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
                <button type="button" onClick={() => setTab("paperwork")}>
                  <FolderUp />
                  <span>
                    <strong>Paperwork</strong>
                    <small>ID, competency, proof of submissions</small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
                <button type="button" onClick={() => setTab("messages")}>
                  <MessagesSquare />
                  <span>
                    <strong>Speak to the team</strong>
                    <small>Your direct conversation</small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              </div>
              {outstanding > 0 ? <p className="field-help">Outstanding invoices: {money(outstanding)}. Paid by local bank transfer when staff issue an invoice.</p> : null}
            </aside>
          </div>
        </>
      )}
      {tab === "deliveries" && (
        <div className="deliveries-list">
          <JourneyTabs journeys={data.journeys} current={activeJourney?.id || ""} onPick={setJourneyTab} />
          {activeJourney ? (
            <DeliveryCard journey={activeJourney} updates={data.updates} documents={data.documents} onUpload={(kind, title, file) => void addRequired(kind, title, file)} />
          ) : (
            <DeliveryCard documents={data.documents} />
          )}
        </div>
      )}
      {tab === "documents" &&
        (data.documents.length ? (
          <div className="documents-list">
            {data.documents.map((d: any) => (
              <article className="staff-document" key={d.id}>
                <div className="staff-document-top">
                  <span className="row-icon">
                    <FileText size={23} />
                  </span>
                  <div>
                    <span className="eyebrow">{d.kind.toUpperCase()}</span>
                    <h3>{d.number}</h3>
                    <p>{d.description}</p>
                  </div>
                  <span className="badge">{d.status}</span>
                </div>
                <div className="staff-document-total">
                  <span>{dateLabel(d.issued_at || d.created_at)}</span>
                  <strong>{money(d.amount_cents + d.tax_cents)}</strong>
                </div>
                {d.kind === "quotation" &&
                (data.quoteRequests || []).some(
                  (q: any) => q.status === "quoted" && (q.id === d.quote_id || (!d.quote_id && q.email === data.user.email)),
                ) ? (
                  <button
                    className="button red small"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const quote = data.quoteRequests.find(
                        (q: any) => q.status === "quoted" && (q.id === d.quote_id || (!d.quote_id && q.email === data.user.email)),
                      );
                      if (!quote) return;
                      void (async () => {
                        setBusy(true);
                        try {
                          await mutate({ action: "accept-quote", quoteId: quote.id });
                          await load(data.user.email);
                          setNotice("Quote accepted. Your invoice will follow if the amount is more than R0.00.");
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  >
                    Accept quote
                  </button>
                ) : null}
                <a className="text-link" href={`/account/documents/${d.id}`}>
                  Open document <ArrowUpRight size={16} />
                </a>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <FileText size={38} />
            <h3>A place for every document.</h3>
            <p>Your issued quotations and invoices will be available here.</p>
          </div>
        ))}
      {tab === "paperwork" && (
        <section>
          <div className="notice" style={{ marginBottom: 24 }}>
            Sensitive docs here. ID, competency and proof of submissions will be stored. ID and competency are compulsory — delay here delays the import.
          </div>
          <div className="form-grid">
            <div className="field">
              <strong>Copy of ID {hasId ? "— received" : "— required"}</strong>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={busy || hasId}
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) void addRequired("id", "Copy of ID", file);
                }}
              />
            </div>
            <div className="field">
              <strong>Competency certificate {hasCompetency ? "— received" : "— required"}</strong>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={busy || hasCompetency}
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) void addRequired("competency", "Competency certificate", file);
                }}
              />
            </div>
            <div className="field">
              <strong>Proof of DFO submission {hasDfo ? "— received" : "— when you have submitted"}</strong>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={busy || hasDfo}
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) void addRequired("dfo-proof", "Proof of DFO submission", file);
                }}
              />
            </div>
          </div>
          <p className="field-help">This preview stores the file name for staff. Live storage on the Worker is next — the requirement is already enforced.</p>
          <div className="staff-list" style={{ marginTop: 28 }}>
            {(data.paperwork || []).map((p: any) => (
              <div className="staff-row" key={p.id}>
                <span className="row-icon">
                  <FolderUp size={21} />
                </span>
                <span className="row-primary">
                  <strong>{p.title}</strong>
                  <small>
                    {p.kind} · {p.status} · {dateLabel(p.created_at)}
                    {p.filename ? ` · ${p.filename}` : ""}
                  </small>
                </span>
                <span className={`badge ${p.status === "received" ? "" : "warm"}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {tab === "messages" && (
        <section className="conversation">
          <div className="conversation-heading">
            <span className="team-avatar">CN</span>
            <div>
              <strong>The Custom Nation team</strong>
              <span>Your private conversation</span>
            </div>
          </div>
          <div className="message-thread">
            {data.messages.length ? (
              data.messages.map((m: any) => (
                <div className={`message-bubble ${m.direction === "client" ? "outgoing" : ""}`} key={m.id}>
                  <span>{m.author}</span>
                  <p>{m.body}</p>
                  <small>{timeLabel(m.created_at)} SAST</small>
                </div>
              ))
            ) : (
              <p className="conversation-empty">Start a conversation. Your messages will stay here with your client record.</p>
            )}
          </div>
          <form
            className="message-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="field">
              Your message
              <textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={3000} placeholder="How can we help?" />
            </label>
            <div>
              <span>The team can read and reply from Operations.</span>
              <button className="button red small" disabled={busy}>
                {busy ? "Sending…" : "Send message"}
                <ArrowUpRight size={16} />
              </button>
            </div>
          </form>
        </section>
      )}
    </PortalShell>
  );
}

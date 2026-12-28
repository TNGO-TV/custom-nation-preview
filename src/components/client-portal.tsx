import { useEffect, useState } from "react";
import { FileText, FolderUp, MessagesSquare, RefreshCw, Truck, Crosshair } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import { QuoteItems, quoteTitle } from "@/components/quote-items";
import { DeliveryCard } from "@/components/delivery-card";
import { OrderJourneyCard, type OrderJourney } from "@/components/order-journey-card";
import { signOutClient } from "@/components/client-auth";
import { dateLabel, money, mutate, timeLabel } from "@/lib/workspace";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

import { ORDER_TERMS_HEADING, ORDER_TERMS_ITEMS, ORDER_TERMS_VERSION } from "@/lib/order-terms";

type Row = Record<string, any>;
type PortalData = {
  user: { id: string; name: string; email: string; phone: string; city: string };
  journeys: Row[];
  updates: Row[];
  documents: Row[];
  receipts: Row[];
  quoteRequests: Row[];
  messages: Row[];
  paperwork: Row[];
  orders?: Row[];
  orderJourneys?: Row[];
  licensing?: Row[];
  trackingUnavailable?: boolean;
};

const QUOTE_STATUS: Record<string, string> = {
  new: "Being prepared",
  reviewing: "Being prepared",
  quoted: "Ready for you",
  accepted: "Accepted",
  closed: "Closed",
  invoiced: "Waiting for payment",
  paid: "Paid",
  in_progress: "In progress",
  completed: "Collected",
  cancelled: "Cancelled",
};

const DOCUMENT_STATUS: Record<string, string> = { issued: "Issued", paid: "Paid", void: "Cancelled" };

const REQUIRED_PAPERWORK = [
  { kind: "id", title: "Copy of ID", required: true },
  { kind: "competency", title: "Competency certificate (for this firearm class)", required: true },
  { kind: "dfo-proof", title: "Proof of DFO submission", required: false },
];

function JourneyTabs({ journeys, current, onPick }: { journeys: Row[]; current: string; onPick: (id: string) => void }) {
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
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [journeyTab, setJourneyTab] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [uploadCat, setUploadCat] = useState("id_document");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/client/portal", { headers: { accept: "application/json" } });
      const json = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.assign("/account");
        return;
      }
      if (!response.ok) throw new Error(json.error || "We couldn’t open your client space.");
      setData(json as PortalData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  if (!data) {
    return (
      <PortalShell tab="overview" onTab={() => {}} onSignOut={() => void signOutClient(setError)}>
        <div className="workspace-title">
          <div className="eyebrow">YOUR PRIVATE SPACE</div>
          <h1>WELCOME.</h1>
        </div>
        {loading ? <div className="loading-panel">Opening your client space…</div> : null}
        {error ? (
          <div className="notice error" role="alert">
            {error}{" "}
            <button className="text-link" type="button" onClick={() => void load()}>
              Try again <RefreshCw size={16} />
            </button>
          </div>
        ) : null}
      </PortalShell>
    );
  }

  const portal = data;
  const legacyJourneyIds = new Set(portal.journeys.map((j) => String(j.id)));
  const relJourneysMapped: Row[] = (portal.orderJourneys ?? [])
    .filter((j) => !legacyJourneyIds.has(String(j.id)))
    .map((j) => ({
      ...j,
      isOrderJourney: true,
      status: j.current_step === "collected" ? "Delivered" : "In progress",
      title: String(j.title || "Your order"),
    }));
  const allJourneys: Row[] = [...relJourneysMapped, ...portal.journeys];

  const relOrderMap = new Map<string, Row>();
  for (const o of portal.orders ?? []) relOrderMap.set(String(o.id), o);
  const mergedQuotes: Row[] = portal.quoteRequests.map((q) => {
    const rel = relOrderMap.get(String(q.id));
    if (!rel) return q;
    relOrderMap.delete(String(q.id));
    return {
      ...q,
      status: rel.cancelled_at ? "cancelled" : String(rel.status || q.status),
      total_cents: Number(rel.total_cents ?? q.total_cents ?? 0),
      reference: rel.reference || q.reference,
      source: rel.source || q.source,
    };
  });
  for (const rel of relOrderMap.values()) {
    mergedQuotes.unshift({
      id: String(rel.id),
      reference: String(rel.reference || String(rel.id).slice(0, 8).toUpperCase()),
      source: String(rel.source || "quote"),
      title: String(rel.title || "Order"),
      spec_family: String(rel.title || "Order"),
      status: rel.cancelled_at ? "cancelled" : String(rel.status || "new"),
      total_cents: Number(rel.total_cents || 0),
      created_at: String(rel.created_at || ""),
      line_items_json: "[]",
    });
  }

  const outstanding = portal.documents
    .filter((d) => d.kind === "invoice" && d.status === "issued")
    .reduce((n, d) => n + Number(d.amount_cents || 0) + Number(d.tax_cents || 0), 0);
  const latest = allJourneys[0];
  const activeJourney = allJourneys.find((j) => j.id === journeyTab) || latest;
  const licensingTick = (kind: string) =>
    (portal.licensing || []).find((l) => l.category === (kind === "id" ? "id_document" : kind) && l.status !== "missing");
  const received = (kind: string) =>
    portal.paperwork.some((p) => p.kind === kind && p.status === "received") || Boolean(licensingTick(kind));
  const journeyCard = activeJourney?.isOrderJourney ? (
    <OrderJourneyCard journey={activeJourney as OrderJourney} />
  ) : (
    <DeliveryCard journey={activeJourney as never} updates={portal.updates as never} documents={portal.documents as never} />
  );
  const docsReady = received("id") && received("competency");
  const waitingQuote = mergedQuotes.find((q) => q.status === "quoted");
  const titles: Record<string, string> = {
    overview: `WELCOME, ${(portal.user.name.split(" ")[0] || "").toUpperCase()}.`,
    deliveries: "YOUR JOURNEY.",
    documents: "QUOTES & DOCUMENTS.",
    paperwork: "SENSITIVE DOCS.",
    messages: "A DIRECT CONVERSATION.",
  };

  async function send() {
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/client/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Your message could not be sent.");
      setBody("");
      setNotice("Message sent. The team will reply here and by email.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }


  async function accept(quoteId: string) {
    if (!termsAccepted) {
      setError("Please read and tick the 5-point Order & Import Acknowledgment before accepting your quote.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await mutate({ action: "accept-quote", quoteId, termsAccepted: true, termsVersion: ORDER_TERMS_VERSION });
      setNotice("Quote accepted. Your EFT invoice follows by email and appears under Documents.");
      setTermsAccepted(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadLicensing(file: File) {
    if (file.size > 1_400_000) {
      setError("Please keep each licensing file under 1.4 MB (PDF, JPEG, PNG, or WebP).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("category", uploadCat);
      form.set("file", file);
      const res = await fetch("/api/client/licensing/upload", { method: "POST", body: form, credentials: "same-origin" });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Could not upload document.");
      setNotice("Document uploaded securely. Only secure@customnation.co.za can open it, and it is deleted once your licence is issued.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalShell tab={tab} onTab={setTab} name={portal.user.name} email={portal.user.email} onSignOut={() => void signOutClient(setError)}>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            <EyebrowPipe />
            {tab === "overview" ? "YOUR PRIVATE CLIENT SPACE" : tab === "deliveries" ? "YOUR JOURNEY" : tab.toUpperCase()}
          </div>
          <h1>{titles[tab]}</h1>
          <p>
            {tab === "overview"
              ? "Your quotes, your build’s journey and your documents, in one place."
              : tab === "deliveries"
                ? "Follow each milestone and see the latest from the team."
                : tab === "documents"
                  ? "Your quote requests, quotations and invoices."
                  : tab === "paperwork"
                    ? "The documents your import needs, and whether we have them."
                    : "Your conversation with the Custom Nation team."}
          </p>
        </div>
      </div>
      {(error || notice) && (
        <div className={`notice ${error ? "error" : "success"}`} role="status" style={{ marginBottom: 24 }}>
          {error || notice}
        </div>
      )}
      {waitingQuote ? (
        <div className="notice" role="status" style={{ marginBottom: 24 }}>
          Your quotation is ready. Nothing is ordered until you accept it.
          <button className="text-link" type="button" onClick={() => setTab("documents")}>
            Review and accept
          </button>
        </div>
      ) : portal.trackingUnavailable ? (
        <div className="notice error" role="alert" style={{ marginBottom: 24 }}>
          We couldn’t load your order tracking just now. Please try again in a minute.
        </div>
      ) : !activeJourney ? (
        <div className="notice" role="status" style={{ marginBottom: 24 }}>
          Tracking opens once your quote is accepted and paid. We’ll email you at each step.
        </div>
      ) : null}
      {!docsReady && activeJourney && activeJourney.status !== "Delivered" ? (
        <div className="notice error" role="alert" style={{ marginBottom: 24 }}>
          We still need your copy of ID and competency certificate for your import and licence.
          <button className="text-link" type="button" onClick={() => setTab("paperwork")}>
            How to send them
          </button>
        </div>
      ) : null}

      {tab === "overview" && (
        <>
          <div className="workspace-stats">
            <button type="button" onClick={() => setTab("documents")}>
              <span>
                QUOTES
                <Crosshair size={17} />
              </span>
              <strong>{String(mergedQuotes.length).padStart(2, "0")}</strong>
              <small>{waitingQuote ? "One is ready for you" : "Requests, quotes & orders"}</small>
            </button>
            <button type="button" onClick={() => setTab("deliveries")}>
              <span>
                ACTIVE JOURNEYS
                <Truck size={17} />
              </span>
              <strong>{String(allJourneys.filter((j) => j.status !== "Delivered").length).padStart(2, "0")}</strong>
              <small>View your progress</small>
            </button>
            <button type="button" onClick={() => setTab("documents")}>
              <span>
                DOCUMENTS
                <FileText size={17} />
              </span>
              <strong>{String(portal.documents.length).padStart(2, "0")}</strong>
              <small>Quotations and invoices</small>
            </button>
          </div>
          <div className="overview-grid">
            <section>
              <div className="subheading">
                <h3>{allJourneys.length > 1 ? "Your orders" : "Your latest journey"}</h3>
                <button className="text-link" type="button" onClick={() => setTab("deliveries")}>
                  View all
                </button>
              </div>
              <JourneyTabs journeys={allJourneys} current={activeJourney?.id || ""} onPick={setJourneyTab} />
              {journeyCard}
            </section>
            <aside>
              <div className="quick-links">
                <button type="button" onClick={() => setTab("documents")}>
                  <FileText />
                  <span>
                    <strong>Quotes & documents</strong>
                    <small>Accept quotes, view invoices</small>
                  </span>
                </button>
                <button type="button" onClick={() => setTab("paperwork")}>
                  <FolderUp />
                  <span>
                    <strong>Sensitive docs</strong>
                    <small>ID, competency, DFO proof</small>
                  </span>
                </button>
                <button type="button" onClick={() => setTab("messages")}>
                  <MessagesSquare />
                  <span>
                    <strong>Speak to the team</strong>
                    <small>Your direct conversation</small>
                  </span>
                </button>
              </div>
              {outstanding > 0 ? (
                <p className="field-help">Outstanding invoices: {money(outstanding)}. Paid by EFT using the reference on your invoice.</p>
              ) : null}
            </aside>
          </div>
        </>
      )}

      {tab === "deliveries" && (
        <div className="deliveries-list">
          <JourneyTabs journeys={allJourneys} current={activeJourney?.id || ""} onPick={setJourneyTab} />
          {journeyCard}
        </div>
      )}

      {tab === "documents" && (
        <>
          <div className="subheading">
            <h3>Your quotes &amp; orders</h3>
          </div>
          {mergedQuotes.length ? (
            <div className="documents-list" style={{ marginBottom: 40 }}>
              {mergedQuotes.map((q) => (
                <article className="staff-document" key={q.id}>
                  <div className="staff-document-top">
                    <span className="row-icon">
                      <Crosshair size={23} />
                    </span>
                    <div>
                      <span className="eyebrow">
                        {q.source === "store" ? "STORE ORDER" : "QUOTE"} {String(q.reference || String(q.id).slice(0, 8)).toUpperCase()}
                      </span>
                      <h3>{q.title || quoteTitle(q) || "Custom build"}</h3>
                    </div>
                    <span className="badge">{QUOTE_STATUS[q.status] || q.status}</span>
                  </div>
                  <QuoteItems quote={q} compact />
                  {q.message ? (
                    <p className="quote-note">
                      <b>YOUR NOTE</b>
                      {q.message}
                    </p>
                  ) : null}
                  <div className="staff-document-total">
                    <span>Requested {dateLabel(q.created_at)}</span>
                    <strong>{Number(q.total_cents) > 0 ? money(Number(q.total_cents)) : "Price to follow"}</strong>
                  </div>
                  {q.status === "quoted" ? (
                    <div style={{ marginTop: 16 }}>
                      <div style={{ background: "#f8f6f2", borderLeft: "3px solid #ad322c", padding: 14, borderRadius: 4, marginBottom: 12, fontSize: 13 }}>
                        <strong style={{ display: "block", marginBottom: 8 }}>{ORDER_TERMS_HEADING}</strong>
                        <ol style={{ margin: "0 0 10px", paddingLeft: 18 }}>
                          {ORDER_TERMS_ITEMS.map((item) => (
                            <li key={item.number} style={{ marginBottom: 4 }}>
                              {item.text}
                              {item.subitems?.length ? (
                                <ul style={{ listStyle: "none", paddingLeft: 12, marginTop: 4 }}>
                                  {item.subitems.map((sub) => (
                                    <li key={sub.label}><strong>{sub.label}.</strong> {sub.text}</li>
                                  ))}
                                </ul>
                              ) : null}
                            </li>
                          ))}
                        </ol>
                        <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontWeight: 600, cursor: "pointer" }}>
                          <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                          <span>I acknowledge and accept all five points above before confirming my order.</span>
                        </label>
                      </div>
                      <button className="button red small" type="button" disabled={busy || !termsAccepted} onClick={() => void accept(q.id)}>
                        {busy ? "Accepting…" : "Accept quote"}
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ marginBottom: 40 }}>
              <Crosshair size={38} />
              <h3>No quote requests yet.</h3>
              <p>
                Build your rifle in the <a href="/customise">configurator</a> or ask for a quote on any brand page.
              </p>
            </div>
          )}
          <div className="subheading">
            <h3>Documents</h3>
          </div>
          {portal.documents.length ? (
            <div className="documents-list">
              {portal.documents.map((d) => (
                <article className="staff-document" key={d.id}>
                  <div className="staff-document-top">
                    <span className="row-icon">
                      <FileText size={23} />
                    </span>
                    <div>
                      <span className="eyebrow">{String(d.kind || "document").replace(/-/g, " ").toUpperCase()}</span>
                      <h3>{d.number}</h3>
                      <p>{d.description}</p>
                    </div>
                    <span className="badge">{DOCUMENT_STATUS[d.status] || d.status}</span>
                  </div>
                  <div className="staff-document-total">
                    <span>{dateLabel(d.issued_at || d.created_at)}</span>
                    <strong>{Number(d.amount_cents || 0) + Number(d.tax_cents || 0) > 0 ? money(Number(d.amount_cents || 0) + Number(d.tax_cents || 0)) : "Price to follow"}</strong>
                  </div>
                  <a className="text-link" href={`/account/documents/${d.id}`}>
                    Open document
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <FileText size={38} />
              <h3>A place for every document.</h3>
              <p>Your invoices and other paperwork from the team appear here.</p>
            </div>
          )}
        </>
      )}

      {tab === "paperwork" && (
        <section>
          <div className="notice" style={{ marginBottom: 20 }}>
            Licensing documents are encrypted at rest. Only <strong>secure@customnation.co.za</strong> can open the files, other staff and your account see a received tick only, and files are permanently deleted from the server once your licence is issued.
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 24, padding: 16, border: "1px solid var(--line, #ddd)", borderRadius: 6 }}>
            <select value={uploadCat} onChange={(e) => setUploadCat(e.target.value)} aria-label="Document type">
              <option value="id_document">South African ID / Passport</option>
              <option value="competency">Competency Certificate</option>
              <option value="proof_of_address">Proof of Address</option>
              <option value="safe_photos">Safe Photos</option>
              <option value="saps_271">SAPS 271</option>
            </select>
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadLicensing(f);
                e.currentTarget.value = "";
              }}
            />
            <small style={{ color: "#666" }}>PDF, JPG, PNG, or WebP · max 1.4 MB</small>
          </div>
          <div className="staff-list">
            {REQUIRED_PAPERWORK.map((item) => {
              const catMap: Record<string, string> = { id: "id_document", competency: "competency", proof: "proof_of_address", safe: "safe_photos", saps271: "saps_271" };
              const licTick = (portal.licensing || []).find((l) => l.category === (catMap[item.kind] || item.kind));
              const done = received(item.kind) || Boolean(licTick && licTick.status !== "missing");
              return (
                <div className="staff-row" key={item.kind}>
                  <span className="row-icon">
                    <FolderUp size={21} />
                  </span>
                  <span className="row-primary">
                    <strong>{item.title}</strong>
                    <small>
                      {licTick?.status === "purged_on_issue"
                        ? "Licence issued — file deleted from server ✓"
                        : done
                          ? "Received ✓ (encrypted — accessible only by secure@customnation.co.za)"
                          : item.required
                            ? "Required before import"
                            : "Upload once ready"}
                    </small>
                  </span>
                  <span className={`badge ${done ? "" : "warm"}`}>{licTick?.status || (done ? "received" : "outstanding")}</span>
                </div>
              );
            })}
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
            {portal.messages.length ? (
              portal.messages.map((m) => (
                <div className={`message-bubble ${m.direction === "client" ? "outgoing" : ""}`} key={m.id}>
                  <span>{m.author}</span>
                  <p>{m.body}</p>
                  <small>{timeLabel(m.created_at)} SAST</small>
                </div>
              ))
            ) : (
              <p className="conversation-empty">Ask the team anything about your build. Replies appear here and in your email.</p>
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
              <span>The team is notified straight away.</span>
              <button className="button red small" disabled={busy}>
                {busy ? "Sending…" : "Send message"}
              </button>
            </div>
          </form>
        </section>
      )}
    </PortalShell>
  );
}

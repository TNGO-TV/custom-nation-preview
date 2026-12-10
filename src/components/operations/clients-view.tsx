import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Download, Lock, MessageSquare, Plus, RefreshCw, Search, Send, ShieldCheck, Trash2, Truck } from "lucide-react";
import { formatStaffError, formatZar, opsFetch, shortDate } from "./operations-helpers";

export function ClientsView({
  initialClientId = "",
  onOpenOrder,
  onOpenJourney,
}: {
  initialClientId?: string;
  onOpenOrder: (orderId: string) => void;
  onOpenJourney?: (journeyId: string) => void;
}) {
  const [clients, setClients] = useState<any[]>([]);
  const [isVaultOwner, setIsVaultOwner] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialClientId);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [messageText, setMessageText] = useState("");
  const [newJourneyTitle, setNewJourneyTitle] = useState("");

  useEffect(() => {
    if (initialClientId) setSelectedId(initialClientId);
  }, [initialClientId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await opsFetch<{ clients: any[]; isVaultOwner: boolean }>(`/api/operations/clients?q=${encodeURIComponent(query)}`);
      setClients(data.clients || []);
      setIsVaultOwner(Boolean(data.isVaultOwner));
      setSelectedId((prev) => {
        if (prev && data.clients.some((c) => c.id === prev)) return prev;
        if (initialClientId && data.clients.some((c) => c.id === initialClientId)) return initialClientId;
        return data.clients[0]?.id || "";
      });
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, [query, initialClientId]);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await opsFetch(`/api/operations/clients/${encodeURIComponent(id)}`);
      setDetail(data);
    } catch (e) {
      setError(formatStaffError(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function verifyTick(fileId: string) {
    setBusy(true);
    setError("");
    try {
      await opsFetch("/api/operations/clients/action", {
        method: "POST",
        body: JSON.stringify({ action: "verify-licensing", fileId }),
      });
      setNotice("Licensing paperwork marked verified.");
      if (selectedId) await loadDetail(selectedId);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  async function purgeAfterIssue(clientId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await opsFetch<{ purgedCount: number }>("/api/operations/clients/action", {
        method: "POST",
        body: JSON.stringify({ action: "purge-licensing", clientId }),
      });
      setNotice(`Licence issued: purged ${res.purgedCount} encrypted file(s) from the server while keeping the audit tick.`);
      if (selectedId) await loadDetail(selectedId);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ops-screen" aria-labelledby="ops-clients-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-clients-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Clients
          </h1>
          <p className="ops-sub">Client details, orders, documents, and licensing paperwork status (files open only for secure@customnation.co.za).</p>
        </div>
        <button type="button" className="ops-btn ops-btn-outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      {error ? (
        <div className="ops-banner is-error" role="alert">
          <span>{error}</span>
          <button type="button" className="ops-btn ops-btn-sm" onClick={() => void load()}>Retry</button>
        </div>
      ) : null}
      {notice ? <div className="ops-banner is-ok" role="status">{notice}</div> : null}

      <div className="ops-toolbar">
        <div className="ops-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search client name, email, or phone…" aria-label="Search clients" />
        </div>
      </div>

      <div className="ops-split">
        <div className="ops-list-pane">
          {loading ? (
            <p className="ops-muted">Loading clients…</p>
          ) : clients.length === 0 ? (
            <div className="ops-empty">No clients found.</div>
          ) : (
            <ul className="ops-card-list">
              {clients.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`ops-list-card${selectedId === c.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedId(c.id)}
                  >
                    <strong className="ops-card-title">{c.name || c.email}</strong>
                    <span className="ops-card-from">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span>
                    <div className="ops-card-foot">
                      <span className="ops-status-chip">{c.order_count || 0} order(s)</span>
                      <span className="ops-muted">
                        {Number(c.licensing_received_count) > 0 ? `Licensing ✓ (${c.licensing_received_count})` : "No licensing files"}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ops-detail-pane">
          {!detail?.client ? (
            <div className="ops-empty">Select a client to inspect orders, documents, and licensing ticks.</div>
          ) : (
            <div className="ops-stack">
              <article className="ops-detail-card">
                <h2>{detail.client.name || detail.client.email}</h2>
                <p className="ops-muted">{detail.client.email}{detail.client.phone ? ` · ${detail.client.phone}` : ""}</p>
              </article>

              <div className="ops-panel">
                <div className="ops-panel-head">
                  <h3 className="ops-panel-title"><ShieldCheck size={15} /> Licensing Paperwork</h3>
                  {isVaultOwner ? (
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline ops-btn-sm"
                      disabled={busy}
                      onClick={() => void purgeAfterIssue(detail.client.id)}
                    >
                      <Trash2 size={14} /> Licence issued — delete files from server
                    </button>
                  ) : (
                    <span className="ops-muted"><Lock size={13} /> Ticks only (files open for secure@customnation.co.za)</span>
                  )}
                </div>
                {detail.licensing?.length ? (
                  <ul className="ops-simple-list">
                    {detail.licensing.map((lic: any) => (
                      <li key={lic.id}>
                        <span>
                          <strong>{String(lic.category).replace(/_/g, " ")}</strong> ·{" "}
                          <span className="ops-status-chip">{lic.status === "purged_on_issue" ? "Purged after issue ✓" : `${lic.status} ✓`}</span>
                          {" "}· {shortDate(lic.uploaded_at)}
                        </span>
                        <span className="ops-inline-row">
                          {lic.status === "received" ? (
                            <button type="button" className="ops-btn ops-btn-sm ops-btn-outline" disabled={busy} onClick={() => void verifyTick(lic.id)}>
                              <CheckCircle2 size={13} /> Verify tick
                            </button>
                          ) : null}
                          {isVaultOwner && lic.has_file ? (
                            <a className="ops-btn ops-btn-sm ops-btn-red" href={`/api/operations/licensing/${encodeURIComponent(lic.id)}/download`}>
                              <Download size={13} /> Open file
                            </a>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ops-muted">No licensing files uploaded yet.</p>
                )}
              </div>

              <div className="ops-panel">
                <h3 className="ops-panel-title">Orders ({detail.orders?.length || 0})</h3>
                {detail.orders?.length ? (
                  <ul className="ops-simple-list">
                    {detail.orders.map((o: any) => (
                      <li key={o.id}>
                        <span><strong>{o.reference}</strong> · {o.title} ({o.status})</span>
                        <span className="ops-inline-row">
                          <strong>{formatZar(o.total_cents)}</strong>
                          <button type="button" className="ops-btn ops-btn-sm ops-btn-outline" onClick={() => onOpenOrder(o.id)}>Open</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ops-muted">No orders yet.</p>
                )}
              </div>

              <div className="ops-panel">
                <h3 className="ops-panel-title"><Truck size={15} /> Customer Journeys ({detail.journeys?.length || 0})</h3>
                {detail.journeys?.length ? (
                  <ul className="ops-simple-list">
                    {detail.journeys.map((j: any) => (
                      <li key={j.id}>
                        <span>
                          <strong>{j.title}</strong> · <span className="ops-status-chip">{j.current_step}</span>
                          {j.dealer_name ? ` · ${j.dealer_name}` : ""}
                        </span>
                        {onOpenJourney ? (
                          <button type="button" className="ops-btn ops-btn-sm ops-btn-outline" onClick={() => onOpenJourney(j.id)}>
                            Open Journey
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ops-muted">No customer journeys opened yet.</p>
                )}
                <div className="ops-inline-row" style={{ marginTop: 10 }}>
                  <input
                    value={newJourneyTitle}
                    onChange={(e) => setNewJourneyTitle(e.target.value)}
                    placeholder="Start a new journey (e.g. MDT ACC Elite build)…"
                    className="ops-input"
                  />
                  <button
                    type="button"
                    className="ops-btn ops-btn-sm ops-btn-red"
                    disabled={busy || !newJourneyTitle.trim()}
                    onClick={async () => {
                      setBusy(true);
                      setError("");
                      try {
                        const res = await opsFetch<{ id?: string }>("/api/operations/journeys/action", {
                          method: "POST",
                          body: JSON.stringify({ action: "create", clientId: detail.client.id, title: newJourneyTitle.trim() }),
                        });
                        setNewJourneyTitle("");
                        await loadDetail(detail.client.id);
                        setNotice("Customer journey opened.");
                        if (res.id && onOpenJourney) onOpenJourney(res.id);
                      } catch (e) {
                        setError(formatStaffError(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Plus size={13} /> Start Journey
                  </button>
                </div>
              </div>

              <div className="ops-panel">
                <h3 className="ops-panel-title"><MessageSquare size={15} /> Messages ({detail.messages?.length || 0})</h3>
                {detail.messages?.length ? (
                  <ul className="ops-simple-list" style={{ marginBottom: 10 }}>
                    {detail.messages.map((m: any) => (
                      <li key={m.id} style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                        <span className="ops-muted" style={{ fontSize: 12 }}>
                          <strong>{m.direction === "outbound" ? "Custom Nation" : detail.client.name || "Client"}</strong> · {shortDate(m.created_at)}
                        </span>
                        <span>{m.body}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ops-muted" style={{ marginBottom: 10 }}>No messages yet.</p>
                )}
                <div className="ops-inline-row">
                  <input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Send a message to this client (portal + email)…"
                    className="ops-input"
                  />
                  <button
                    type="button"
                    className="ops-btn ops-btn-sm ops-btn-dark"
                    disabled={busy || !messageText.trim()}
                    onClick={async () => {
                      setBusy(true);
                      setError("");
                      try {
                        await opsFetch("/api/operations/clients/action", {
                          method: "POST",
                          body: JSON.stringify({ action: "send-message", clientId: detail.client.id, body: messageText.trim() }),
                        });
                        setMessageText("");
                        await loadDetail(detail.client.id);
                        setNotice("Message sent to client.");
                      } catch (e) {
                        setError(formatStaffError(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Send size={13} /> Send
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

import { useCallback, useEffect, useState } from "react";
import { Archive, ArrowUpRight, Mail, Plus, RefreshCw, RotateCcw, Search, Send, User } from "lucide-react";
import { formatStaffError, opsFetch, shortDate } from "./operations-helpers";

type InboxItem = {
  id: string;
  orderId?: string | null;
  clientId?: string | null;
  reference?: string;
  kind: "enquiry" | "quote" | "store_order" | "message";
  title: string;
  fromName: string;
  fromEmail: string;
  fromPhone: string;
  preview: string;
  status: string;
  needsAction: boolean;
  assignedTo: string;
  replyNote?: string;
  createdAt: string;
};

const KIND_LABELS: Record<InboxItem["kind"], string> = {
  enquiry: "Enquiry",
  quote: "Quote",
  store_order: "Store order",
  message: "Message",
};

export function InboxView({
  onCountChange,
  onOpenOrder,
  onOpenClient,
}: {
  onCountChange?: (needsAction: number) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenClient?: (clientId: string) => void;
}) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, needsAction: 0, enquiries: 0, quotes: 0, storeOrders: 0, messages: 0 });
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [replyText, setReplyText] = useState("");
  const [assignText, setAssignText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ type: typeFilter, status: statusFilter, q: query });
      const data = await opsFetch<{ items: InboxItem[]; counts: typeof counts }>(`/api/operations/inbox?${qs}`);
      setItems(data.items || []);
      setCounts(data.counts);
      onCountChange?.(data.counts.needsAction);
      setSelectedId((prev) => (prev && data.items.some((i) => i.id === prev) ? prev : data.items[0]?.id || ""));
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, query, onCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = items.find((i) => i.id === selectedId) || null;

  useEffect(() => {
    setAssignText(selected?.assignedTo || "");
    setReplyText("");
  }, [selected?.id, selected?.assignedTo]);

  async function runAction(action: string, extra: Record<string, unknown> = {}) {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await opsFetch("/api/operations/inbox/action", {
        method: "POST",
        body: JSON.stringify({ action, kind: selected.kind, id: selected.id, ...extra }),
      });
      setNotice(action === "reply" ? "Reply sent and logged." : action === "archive" ? "Item archived." : "Saved.");
      if (action === "reply") setReplyText("");
      await load();
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ops-screen" aria-labelledby="ops-inbox-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-inbox-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Inbox
          </h1>
          <p className="ops-sub">
            {counts.needsAction} needing action · {counts.enquiries} enquiries · {counts.quotes} quotes · {counts.storeOrders} store orders · {counts.messages} messages
          </p>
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
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, reference, or message…"
            aria-label="Search inbox"
          />
        </div>
        <div className="ops-pills" role="group" aria-label="Filter by type">
          {[
            ["all", "All"],
            ["enquiry", `Enquiries (${counts.enquiries})`],
            ["quote", `Quotes (${counts.quotes})`],
            ["store_order", `Store Orders (${counts.storeOrders})`],
            ["message", `Messages (${counts.messages})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`ops-pill${typeFilter === id ? " is-active" : ""}`}
              onClick={() => setTypeFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className="ops-select">
          <option value="open">Open items</option>
          <option value="needs_action">Needs action</option>
          <option value="archived">Archived</option>
          <option value="all">Everything</option>
        </select>
      </div>

      <div className="ops-split">
        <div className="ops-list-pane" role="region" aria-label="Inbox queue">
          {loading ? (
            <p className="ops-muted">Loading inbox…</p>
          ) : items.length === 0 ? (
            <div className="ops-empty">
              <p>Nothing waiting here.</p>
            </div>
          ) : (
            <ul className="ops-card-list">
              {items.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <button
                    type="button"
                    className={`ops-list-card${selected?.id === item.id ? " is-selected" : ""}${item.needsAction ? " is-unread" : ""}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <div className="ops-card-top">
                      <span className={`ops-tag is-${item.kind}`}>{KIND_LABELS[item.kind]}</span>
                      <span className="ops-card-date">{shortDate(item.createdAt)}</span>
                    </div>
                    <strong className="ops-card-title">{item.title}</strong>
                    <span className="ops-card-from">{item.fromName || item.fromEmail}</span>
                    <p className="ops-card-preview">{item.preview}</p>
                    <div className="ops-card-foot">
                      <span className="ops-status-chip">{item.status}</span>
                      {item.assignedTo ? <span className="ops-muted">Assigned: {item.assignedTo}</span> : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ops-detail-pane">
          {!selected ? (
            <div className="ops-empty">Select an item to read, assign, or reply.</div>
          ) : (
            <article className="ops-detail-card">
              <div className="ops-detail-head">
                <div>
                  <span className={`ops-tag is-${selected.kind}`}>{KIND_LABELS[selected.kind]}</span>
                  <h2>{selected.title}</h2>
                  <p className="ops-muted">
                    {selected.fromName} · {selected.fromEmail}
                    {selected.fromPhone ? ` · ${selected.fromPhone}` : ""} · {shortDate(selected.createdAt)}
                  </p>
                </div>
                <div className="ops-detail-actions">
                  {selected.kind === "enquiry" ? (
                    <button
                      type="button"
                      className="ops-btn ops-btn-red"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError("");
                        try {
                          const res = await opsFetch<{ orderId?: string; reference?: string }>("/api/operations/inbox/action", {
                            method: "POST",
                            body: JSON.stringify({ action: "convert-to-order", kind: "enquiry", id: selected.id }),
                          });
                          await load();
                          if (res.orderId) onOpenOrder(res.orderId);
                        } catch (e) {
                          setError(formatStaffError(e));
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      <Plus size={14} /> Convert to Quote/Order
                    </button>
                  ) : null}
                  {selected.orderId ? (
                    <button type="button" className="ops-btn ops-btn-red" onClick={() => onOpenOrder(selected.orderId!)}>
                      Open in Orders <ArrowUpRight size={15} />
                    </button>
                  ) : null}
                  {selected.clientId && onOpenClient ? (
                    <button type="button" className="ops-btn ops-btn-outline" onClick={() => onOpenClient(selected.clientId!)}>
                      <User size={14} /> Open Client
                    </button>
                  ) : null}
                  {selected.status === "archived" ? (
                    <button type="button" className="ops-btn ops-btn-outline" disabled={busy} onClick={() => void runAction("restore")}>
                      <RotateCcw size={14} /> Restore
                    </button>
                  ) : (
                    <button type="button" className="ops-btn ops-btn-outline" disabled={busy} onClick={() => void runAction("archive")}>
                      <Archive size={14} /> Archive
                    </button>
                  )}
                </div>
              </div>

              <div className="ops-message-body">{selected.preview}</div>
              {selected.replyNote ? (
                <div className="ops-note-box">
                  <strong>Last staff reply:</strong>
                  <p>{selected.replyNote}</p>
                </div>
              ) : null}

              {selected.kind !== "message" ? (
                <div className="ops-inline-row">
                  <label className="ops-field-inline">
                    <span>Assign to</span>
                    <input
                      value={assignText}
                      onChange={(e) => setAssignText(e.target.value)}
                      placeholder="e.g. Jonathan or Sales"
                    />
                  </label>
                  <button
                    type="button"
                    className="ops-btn ops-btn-outline"
                    disabled={busy}
                    onClick={() => void runAction("assign", { assignedTo: assignText })}
                  >
                    Save assignment
                  </button>
                </div>
              ) : null}

              {selected.kind === "enquiry" || selected.kind === "message" ? (
                <form
                  className="ops-reply-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAction("reply", { reply: replyText });
                  }}
                >
                  <label className="ops-field">
                    <span>
                      <Mail size={14} aria-hidden="true" /> Quick reply (emails from sales@customnation.co.za{selected.kind === "message" ? " & posts to client portal" : ""})
                    </span>
                    <textarea
                      rows={4}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write your reply…"
                      required
                    />
                  </label>
                  <button type="submit" className="ops-btn ops-btn-red" disabled={busy || !replyText.trim()}>
                    <Send size={14} /> {busy ? "Sending…" : "Send reply"}
                  </button>
                </form>
              ) : null}
            </article>
          )}
        </div>
      </div>
    </section>
  );
}

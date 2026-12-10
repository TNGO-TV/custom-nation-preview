import { useCallback, useEffect, useState } from "react";
import { FileText, Package, RefreshCw, User } from "lucide-react";
import { formatStaffError, formatZar, opsFetch, shortDate } from "./operations-helpers";

type DocumentRow = {
  id: string;
  order_id: string | null;
  client_id: string | null;
  kind: string;
  number: string;
  title: string;
  description: string;
  serials: string;
  amount_cents: number;
  status: string;
  client_visible: number;
  created_at: string;
  client_name?: string;
  client_email?: string;
  order_reference?: string;
};

const KIND_FILTERS = [
  { id: "all", label: "All" },
  { id: "quote", label: "Quotes" },
  { id: "invoice", label: "EFT Invoices" },
  { id: "saps-271", label: "SAPS 271" },
  { id: "delivery-note", label: "Delivery Notes" },
  { id: "purchase-order", label: "USA POs (Internal)" },
];

export function DocumentsView({
  onOpenOrder,
  onOpenClient,
}: {
  onOpenOrder: (orderId: string) => void;
  onOpenClient: (clientId: string) => void;
}) {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ kind });
      if (query.trim()) qs.set("q", query.trim());
      const res = await opsFetch<{ documents: DocumentRow[] }>(`/api/operations/documents?${qs}`);
      setDocuments(res.documents || []);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, [kind, query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="ops-screen" aria-labelledby="ops-docs-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-docs-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Documents
          </h1>
          <p className="ops-sub">Every quote, EFT invoice, SAPS 271, delivery note, and internal purchase order across all clients.</p>
        </div>
        <button type="button" className="ops-btn ops-btn-outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </header>

      <div className="ops-toolbar">
        <div className="ops-pills" role="tablist" aria-label="Document type filter">
          {KIND_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={kind === f.id}
              className={`ops-pill${kind === f.id ? " is-active" : ""}`}
              onClick={() => setKind(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="ops-search-row">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search document number, client, order ref, or serial…"
            aria-label="Search documents"
          />
        </div>
      </div>

      {error ? <div className="ops-banner is-error" role="alert">{error}</div> : null}

      <div className="ops-panel">
        {loading ? (
          <p className="ops-muted">Loading documents…</p>
        ) : documents.length === 0 ? (
          <div className="ops-empty">No documents match this filter yet.</div>
        ) : (
          <table className="ops-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Number &amp; Title</th>
                <th>Client</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td>{shortDate(d.created_at)}</td>
                  <td>
                    <span className="ops-tag">
                      <FileText size={11} style={{ marginRight: 4, display: "inline" }} />
                      {d.kind}
                    </span>
                    {d.client_visible === 0 ? <div className="ops-muted" style={{ fontSize: 11 }}>Internal</div> : null}
                  </td>
                  <td>
                    <strong>{d.number || d.title}</strong>
                    {d.number && d.title && d.title !== d.number ? <div className="ops-muted">{d.title}</div> : null}
                    {d.serials ? <div className="ops-muted">S/N: {d.serials}</div> : null}
                  </td>
                  <td>
                    {d.client_name || d.client_email || "—"}
                    {d.order_reference ? <div className="ops-muted">{d.order_reference}</div> : null}
                  </td>
                  <td>{d.amount_cents > 0 ? formatZar(d.amount_cents) : "—"}</td>
                  <td><span className="ops-status-chip">{d.status}</span></td>
                  <td>
                    <div className="ops-inline-row">
                      {d.order_id ? (
                        <button type="button" className="ops-btn ops-btn-sm ops-btn-outline" onClick={() => onOpenOrder(d.order_id!)}>
                          <Package size={12} /> Order
                        </button>
                      ) : null}
                      {d.client_id ? (
                        <button type="button" className="ops-btn ops-btn-sm ops-btn-outline" onClick={() => onOpenClient(d.client_id!)}>
                          <User size={12} /> Client
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

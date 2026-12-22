import { useCallback, useEffect, useState } from "react";
import { Archive, Check, ExternalLink, Package, Plus, RefreshCw, Send, Truck, User } from "lucide-react";
import {
  formatStaffError,
  JOURNEY_STEP_OPTIONS,
  JOURNEY_SUB_CHECKS,
  opsFetch,
  shortDate,
} from "./operations-helpers";
import { asJourneyOrigin, clientJourneyStep, journeyEmailNotice, type JourneyUpdate } from "@/lib/order-journey";
import { formatZaDateTime } from "@/lib/za-time";

type JourneyRow = {
  id: string;
  order_id: string | null;
  client_id: string | null;
  title: string;
  origin_region: string;
  current_step: string;
  checks_json: string;
  dealer_name: string;
  serials: string;
  travel_date: string;
  note: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_email?: string;
  client_phone?: string;
  order_reference?: string;
  order_status?: string;
};

type ClientOption = { id: string; name: string; email: string };

const STEP_SHORT: Record<string, string> = {
  ordered: "Ordered",
  shipped: "Shipped",
  landed_ortambo: "OR Tambo",
  dealer_saps_registry: "SAPS Registry",
  saps_271_issued: "SAPS 271",
  licensing: "Licensing",
  ready_for_collection: "Ready",
  collected: "Collected",
};

export function JourneysView({
  initialJourneyId,
  onCountChange,
  onOpenOrder,
  onOpenClient,
}: {
  initialJourneyId?: string;
  onCountChange?: (activeCount: number) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenClient: (clientId: string) => void;
}) {
  const [journeys, setJourneys] = useState<JourneyRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [stepFilter, setStepFilter] = useState("active");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialJourneyId || "");
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [waLink, setWaLink] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ clientId: "", title: "", originRegion: "usa", dealerName: "", serials: "" });

  // Editable detail fields
  const [originRegion, setOriginRegion] = useState("usa");
  const [currentStep, setCurrentStep] = useState("ordered");
  const [checks, setChecks] = useState<string[]>([]);
  const [dealerName, setDealerName] = useState("");
  const [serials, setSerials] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (initialJourneyId) setSelectedId(initialJourneyId);
  }, [initialJourneyId]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ step: stepFilter });
      if (query.trim()) qs.set("q", query.trim());
      const [jData, cData] = await Promise.all([
        opsFetch<{ journeys: JourneyRow[]; counts: Record<string, number> }>(`/api/operations/journeys?${qs}`),
        opsFetch<{ clients: ClientOption[] }>("/api/operations/clients"),
      ]);
      setJourneys(jData.journeys || []);
      setCounts(jData.counts || {});
      setClients(cData.clients || []);
      onCountChange?.(jData.counts?.active ?? 0);
      setSelectedId((prev) =>
        prev && jData.journeys.some((j) => j.id === prev) ? prev : jData.journeys[0]?.id || "",
      );
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, [stepFilter, query, onCountChange]);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await opsFetch<any>(`/api/operations/journeys/${encodeURIComponent(id)}`);
      setDetail(data);
      const j = data.journey || {};
      setOriginRegion(j.origin_region || "usa");
      setCurrentStep(j.current_step || "ordered");
      try {
        const parsed = JSON.parse(j.checks_json || "[]");
        setChecks(Array.isArray(parsed) ? parsed.map(String) : []);
      } catch {
        setChecks([]);
      }
      setDealerName(j.dealer_name || "");
      setSerials(j.serials || "");
      setTravelDate(j.travel_date || "");
      setNote(j.note || "");
    } catch (e) {
      setError(formatStaffError(e));
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  async function runAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setError("");
    setNotice("");
    setWaLink("");
    try {
      const res = await opsFetch<any>("/api/operations/journeys/action", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.whatsappLink) setWaLink(res.whatsappLink);
      const outcome = res.email ? journeyEmailNotice(res.email.status, res.email.to) : { ok: true, text: successMsg };
      if (outcome.ok) setNotice(outcome.text);
      await loadList();
      // After loadList, which clears the error banner.
      if (!outcome.ok) setError(outcome.text);
      if (res.id && payload.action === "create") {
        setSelectedId(res.id);
        await loadDetail(res.id);
      } else if (selectedId) {
        await loadDetail(selectedId);
      }
      return res;
    } catch (e) {
      setError(formatStaffError(e));
      return null;
    } finally {
      setBusy(false);
    }
  }

  function toggleCheck(id: string) {
    setChecks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const j = detail?.journey as JourneyRow | undefined;
  const visibleSteps = JOURNEY_STEP_OPTIONS.filter((s) => originRegion !== "local" || !s.importOnly);
  const updates = (detail?.updates || []) as JourneyUpdate[];
  const currentIdx = Math.max(0, visibleSteps.findIndex((s) => s.id === currentStep));

  return (
    <section className="ops-screen" aria-labelledby="ops-journeys-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-journeys-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Customer Journey
          </h1>
          <p className="ops-sub">
            Track every client rifle or component from order to import, SAPS Registry, SAPS 271, licensing, and collection.
          </p>
        </div>
        <div className="ops-header-actions">
          <button type="button" className="ops-btn ops-btn-red" onClick={() => setShowNew((v) => !v)}>
            <Plus size={15} /> New journey
          </button>
          <button type="button" className="ops-btn ops-btn-outline" onClick={() => void loadList()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      {showNew ? (
        <form
          className="ops-panel ops-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void runAction({ action: "create", ...newForm }, "Customer journey opened. The client can see it in their portal.").then((res) => {
              if (res?.ok) {
                setShowNew(false);
                setNewForm({ clientId: "", title: "", originRegion: "usa", dealerName: "", serials: "" });
                setStepFilter("active");
              }
            });
          }}
        >
          <label className="ops-field">
            <span>Client</span>
            <select required value={newForm.clientId} onChange={(e) => setNewForm({ ...newForm, clientId: e.target.value })}>
              <option value="">Choose a client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name || c.email} ({c.email})</option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span>Journey title</span>
            <input required value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} placeholder="e.g. MDT ACC Elite + IBI 6.5 Creedmoor" />
          </label>
          <label className="ops-field">
            <span>Origin</span>
            <select value={newForm.originRegion} onChange={(e) => setNewForm({ ...newForm, originRegion: e.target.value })}>
              <option value="usa">USA Import</option>
              <option value="europe">Europe Import</option>
              <option value="nz">New Zealand Import</option>
              <option value="local">Local South Africa</option>
            </select>
          </label>
          <label className="ops-field">
            <span>Partner dealer</span>
            <input value={newForm.dealerName} onChange={(e) => setNewForm({ ...newForm, dealerName: e.target.value })} placeholder="e.g. Swartland Armory" />
          </label>
          <label className="ops-field">
            <span>Serial number(s)</span>
            <input value={newForm.serials} onChange={(e) => setNewForm({ ...newForm, serials: e.target.value })} placeholder="Optional" />
          </label>
          <div className="ops-form-actions">
            <button type="submit" className="ops-btn ops-btn-red" disabled={busy}>Open journey</button>
            <button type="button" className="ops-btn ops-btn-outline" onClick={() => setShowNew(false)}>Cancel</button>
          </div>
        </form>
      ) : null}

      <div className="ops-toolbar">
        <div className="ops-pills" role="tablist" aria-label="Journey stage filter">
          {[
            { id: "active", label: `Active (${counts.active ?? 0})` },
            { id: "all", label: `All (${counts.all ?? 0})` },
            ...JOURNEY_STEP_OPTIONS.map((s) => ({
              id: s.id,
              label: `${STEP_SHORT[s.id] || s.label}${counts[s.id] ? ` (${counts[s.id]})` : ""}`,
            })),
            { id: "archived", label: `Archived (${counts.archived ?? 0})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={stepFilter === f.id}
              className={`ops-pill${stepFilter === f.id ? " is-active" : ""}`}
              onClick={() => setStepFilter(f.id)}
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
            placeholder="Search client, build title, order ref, dealer, or serial…"
            aria-label="Search customer journeys"
          />
        </div>
      </div>

      {error ? <div className="ops-banner is-error" role="alert">{error}</div> : null}
      {notice || waLink ? (
        <div className="ops-banner is-ok" role="status">
          <span>{notice || "Tell the client on WhatsApp instead:"}</span>
          {waLink ? (
            <a className="ops-btn ops-btn-sm ops-btn-dark" href={waLink} target="_blank" rel="noreferrer" style={{ marginLeft: 12 }}>
              Open WhatsApp message <ExternalLink size={13} />
            </a>
          ) : null}
        </div>
      ) : null}

      <div className="ops-split">
        <div className="ops-list-pane">
          {loading ? (
            <p className="ops-muted">Loading customer journeys…</p>
          ) : journeys.length === 0 ? (
            <div className="ops-empty">
              No customer journeys in this view yet. Click <strong>New journey</strong> above, or mark an order paid in <strong>Orders</strong> to open one automatically.
            </div>
          ) : (
            <ul className="ops-card-list">
              {journeys.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className={`ops-list-card${selectedId === row.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedId(row.id)}
                  >
                    <div className="ops-card-top">
                      <span className="ops-tag">{STEP_SHORT[row.current_step] || row.current_step}</span>
                      <span className="ops-card-date">{shortDate(row.updated_at)}</span>
                    </div>
                    <strong className="ops-card-title">{row.title}</strong>
                    <span className="ops-card-from">
                      {row.client_name || row.client_email || "Client"}
                      {row.order_reference ? ` · ${row.order_reference}` : ""}
                    </span>
                    <span className="ops-card-preview">
                      {String(row.origin_region || "usa").toUpperCase()}
                      {row.dealer_name ? ` · ${row.dealer_name}` : ""}
                      {row.serials ? ` · S/N ${row.serials}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ops-detail-pane">
          {!j ? (
            <div className="ops-empty">Choose a customer journey to update its stage, checklist, dealer, or serial numbers.</div>
          ) : (
            <div className="ops-detail-stack">
              <div className="ops-panel">
                <div className="ops-detail-head">
                  <div>
                    <span className="ops-tag">{String(j.origin_region || "usa").toUpperCase()} · {STEP_SHORT[j.current_step] || j.current_step}</span>
                    <h2>{j.title}</h2>
                    <p className="ops-muted">
                      {j.client_name || "Client"} · {j.client_email || ""}
                      {j.client_phone ? ` · ${j.client_phone}` : ""}
                      {j.order_reference ? ` · Order ${j.order_reference}` : ""}
                    </p>
                  </div>
                  <div className="ops-inline-row">
                    {j.client_id ? (
                      <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" onClick={() => onOpenClient(j.client_id!)}>
                        <User size={14} /> Open Client
                      </button>
                    ) : null}
                    {j.order_id ? (
                      <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" onClick={() => onOpenOrder(j.order_id!)}>
                        <Package size={14} /> Open Order
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline ops-btn-sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          { action: j.archived_at ? "restore" : "archive", journeyId: j.id },
                          j.archived_at ? "Journey restored." : "Journey archived.",
                        )
                      }
                    >
                      <Archive size={14} /> {j.archived_at ? "Restore" : "Archive"}
                    </button>
                  </div>
                </div>

                {/* Clickable visual pipeline */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }} role="group" aria-label="Journey stages">
                  {visibleSteps.map((s, idx) => {
                    const done = idx < currentIdx;
                    const active = s.id === currentStep;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setCurrentStep(s.id)}
                        className={`ops-pill${active ? " is-active" : ""}`}
                        style={done ? { borderColor: "#14532d", color: "#14532d", background: "#f0fdf4" } : undefined}
                      >
                        {done ? <Check size={12} style={{ marginRight: 4, display: "inline" }} /> : null}
                        {idx + 1}. {s.id === "shipped" ? clientJourneyStep(s.id, asJourneyOrigin(originRegion)).label : STEP_SHORT[s.id] || s.label}
                      </button>
                    );
                  })}
                </div>
                {currentStep !== j.current_step ? (
                  <p className="ops-banner is-error" role="status" style={{ marginTop: 12 }}>
                    Not saved yet. The client is told only when you press “Save &amp; email client” below.
                  </p>
                ) : null}
              </div>

              <div className="ops-panel">
                <h3 className="ops-panel-title"><Truck size={15} /> Stage, Dealer &amp; Serial Details</h3>
                <div className="ops-form-grid">
                  <label className="ops-field">
                    <span>Origin</span>
                    <select value={originRegion} onChange={(e) => setOriginRegion(e.target.value)}>
                      <option value="usa">USA Import</option>
                      <option value="europe">Europe Import</option>
                      <option value="nz">New Zealand Import</option>
                      <option value="local">Local South Africa</option>
                    </select>
                  </label>
                  <label className="ops-field">
                    <span>Current stage</span>
                    <select value={currentStep} onChange={(e) => setCurrentStep(e.target.value)}>
                      {visibleSteps.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="ops-field">
                    <span>Partner dealer</span>
                    <input value={dealerName} onChange={(e) => setDealerName(e.target.value)} placeholder="e.g. Swartland Armory" />
                  </label>
                  <label className="ops-field">
                    <span>Serial number(s)</span>
                    <input value={serials} onChange={(e) => setSerials(e.target.value)} placeholder="Serial number" />
                  </label>
                  <label className="ops-field">
                    <span>Estimated arrival / handover date</span>
                    <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} />
                  </label>
                  <label className="ops-field">
                    <span>Client update note</span>
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Included in client email & portal" />
                  </label>
                </div>

                <div style={{ marginTop: 14 }}>
                  <p className="ops-muted" style={{ marginBottom: 8, fontWeight: 600 }}>Milestone checklist</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8 }}>
                    {JOURNEY_SUB_CHECKS.map((chk) => (
                      <label key={chk.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checks.includes(chk.id)}
                          onChange={() => toggleCheck(chk.id)}
                        />
                        <span>{chk.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="ops-inline-row" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="ops-btn ops-btn-red"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        {
                          action: "update",
                          journeyId: j.id,
                          originRegion,
                          currentStep,
                          checks,
                          dealerName,
                          serials,
                          travelDate,
                          note,
                          notifyClient: true,
                        },
                        "Customer journey saved and client emailed.",
                      )
                    }
                  >
                    <Send size={14} /> Save &amp; email client
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn-outline"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        {
                          action: "update",
                          journeyId: j.id,
                          originRegion,
                          currentStep,
                          checks,
                          dealerName,
                          serials,
                          travelDate,
                          note,
                          notifyClient: false,
                        },
                        "Customer journey saved (no email sent).",
                      )
                    }
                  >
                    Save silently
                  </button>
                  {originRegion !== "local" ? (
                    <button
                      type="button"
                      className="ops-btn ops-btn-dark"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          { action: "send-purchase-order", journeyId: j.id, note },
                          "USA Purchase Order queued in Outbox & Documents.",
                        )
                      }
                    >
                      Queue USA Purchase Order
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="ops-panel">
                <h3 className="ops-panel-title"><Send size={15} /> Updates sent</h3>
                {updates.length ? (
                  <ul className="ops-simple-list">
                    {updates.map((u) => (
                      <li key={u.id}>
                        <span>
                          <strong>{clientJourneyStep(u.step, asJourneyOrigin(j.origin_region)).label}</strong>
                          {u.note ? ` · ${u.note}` : ""}
                        </span>
                        <span>
                          {formatZaDateTime(u.created_at)}
                          {u.email === "sent"
                            ? ` · emailed ${u.emailTo}`
                            : u.email === "skipped"
                              ? " · saved without email"
                              : u.email
                                ? " · email NOT sent"
                                : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ops-muted">Nothing has been saved on this journey yet.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

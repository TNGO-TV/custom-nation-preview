import { lazy, Suspense, useEffect, useState } from "react";
import { Crosshair, ExternalLink, Globe, ShoppingBag, SlidersHorizontal, Tag } from "lucide-react";
import { PricesTab } from "@/components/prices-tab";
import { StaffLandedCost } from "@/components/staff-landed-cost";
import { formatStaffError, opsFetch } from "./operations-helpers";

const StoreTab = lazy(() => import("@/components/store-tab").then((m) => ({ default: m.StoreTab })));
const CpqShell = lazy(() => import("@/components/cpq-shell").then((m) => ({ default: m.CpqShell })));

type SubTab = "store" | "prices" | "configurator" | "build-preview" | "sa-usa";

type ConfigForm = {
  name: string;
  group: string;
  brand: string;
  priceZar: string;
  description: string;
  sort: string;
  active: boolean;
};

function recordToForm(draft: Record<string, any> = {}): ConfigForm {
  const priceNum =
    typeof draft.price === "number"
      ? draft.price
      : typeof draft.priceZar === "number"
        ? draft.priceZar
        : typeof draft.priceCents === "number"
          ? Math.round(draft.priceCents / 100)
          : "";
  return {
    name: String(draft.name || draft.label || ""),
    group: String(draft.group || draft.groupSlug || draft.category || ""),
    brand: String(draft.brand || ""),
    priceZar: priceNum === "" ? "" : String(priceNum),
    description: String(draft.description || draft.summary || draft.note || ""),
    sort: draft.sort !== undefined && draft.sort !== null ? String(draft.sort) : "0",
    active: draft.active !== false,
  };
}

export function StorePricesView({ initialSub = "store" }: { initialSub?: SubTab }) {
  const [sub, setSub] = useState<SubTab>(initialSub);
  const [configRecords, setConfigRecords] = useState<any[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [form, setForm] = useState<ConfigForm>(recordToForm());
  const [cfgBusy, setCfgBusy] = useState(false);
  const [cfgErr, setCfgErr] = useState("");
  const [cfgOk, setCfgOk] = useState("");
  const [tabNotice, setTabNotice] = useState("");
  const [tabError, setTabError] = useState("");

  useEffect(() => {
    setSub(initialSub);
  }, [initialSub]);

  useEffect(() => {
    if (sub !== "configurator") return;
    setCfgErr("");
    opsFetch<{ records: any[] }>("/api/content")
      .then((res) => {
        const list = (res.records || []).filter((r) => r.kind === "configurator-group" || r.kind === "configurator-option");
        setConfigRecords(list);
        if (list[0] && !selectedSlug) {
          setSelectedSlug(`${list[0].kind}:${list[0].slug}`);
          setForm(recordToForm(list[0].draft));
        }
      })
      .catch((e) => setCfgErr(formatStaffError(e)));
  }, [sub, selectedSlug]);

  async function saveConfigurator(publish: boolean) {
    const rec = configRecords.find((r) => `${r.kind}:${r.slug}` === selectedSlug);
    if (!rec) return;
    setCfgBusy(true);
    setCfgErr("");
    setCfgOk("");
    try {
      const priceVal = form.priceZar.trim() === "" ? undefined : Number(form.priceZar);
      if (priceVal !== undefined && !Number.isFinite(priceVal)) {
        throw new Error("Enter a valid rand price or leave it blank.");
      }
      const nextContent: Record<string, unknown> = {
        ...(rec.draft || {}),
        name: form.name.trim() || rec.slug,
        description: form.description.trim(),
        sort: Number(form.sort || 0) || 0,
        active: form.active,
      };
      if (form.group.trim()) nextContent.group = form.group.trim();
      if (form.brand.trim()) nextContent.brand = form.brand.trim();
      if (priceVal !== undefined) nextContent.price = priceVal;

      await opsFetch("/api/content", {
        method: "POST",
        body: JSON.stringify({ action: publish ? "publish" : "save", kind: rec.kind, slug: rec.slug, content: nextContent }),
      });
      setConfigRecords((prev) => prev.map((r) => (`${r.kind}:${r.slug}` === selectedSlug ? { ...r, draft: nextContent } : r)));
      setCfgOk(publish ? "Configurator option published." : "Draft saved.");
    } catch (e) {
      setCfgErr(formatStaffError(e));
    } finally {
      setCfgBusy(false);
    }
  }

  const selectedRec = configRecords.find((r) => `${r.kind}:${r.slug}` === selectedSlug);

  return (
    <section className="ops-screen" aria-labelledby="ops-store-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-store-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Store &amp; Prices
          </h1>
          <p className="ops-sub">Individual Store components, Featured shelves, catalogue ZAR prices, rifle configurator, and SA–USA landed rates.</p>
        </div>
        <div className="ops-header-actions">
          <span className="ops-status-chip">Public /store hidden (404)</span>
          <a className="ops-btn ops-btn-outline" href="/store" target="_blank" rel="noreferrer">
            Preview Store <ExternalLink size={14} />
          </a>
        </div>
      </header>

      <div className="ops-subtabs" role="tablist" aria-label="Store and pricing sections">
        {[
          { id: "store" as const, label: "Store products & shelves", Icon: ShoppingBag },
          { id: "prices" as const, label: "Catalogue prices", Icon: Tag },
          { id: "configurator" as const, label: "Configurator options", Icon: SlidersHorizontal },
          { id: "build-preview" as const, label: "Live Rifle Builder", Icon: Crosshair },
          { id: "sa-usa" as const, label: "SA–USA & RIG rates", Icon: Globe },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={sub === id}
            className="ops-subtab"
            onClick={() => {
              setSub(id);
              setTabNotice("");
              setTabError("");
            }}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tabError ? <div className="ops-banner is-error" role="alert">{tabError}</div> : null}
      {tabNotice ? <div className="ops-banner is-ok" role="status">{tabNotice}</div> : null}

      {sub === "store" ? (
        <div role="tabpanel">
          <Suspense fallback={<p className="ops-muted">Loading Store product manager…</p>}>
            <StoreTab setNotice={setTabNotice} setError={setTabError} />
          </Suspense>
        </div>
      ) : null}

      {sub === "prices" ? (
        <div role="tabpanel" className="ops-panel">
          <PricesTab setNotice={setTabNotice} setError={setTabError} />
        </div>
      ) : null}

      {sub === "configurator" ? (
        <div role="tabpanel" className="ops-split">
          <div className="ops-list-pane">
            <p className="ops-muted" style={{ marginBottom: 10 }}>
              Edit rifle configurator groups and options below, or switch to <strong>Live Rifle Builder</strong> to test the full build flow.
            </p>
            {cfgErr ? <div className="ops-banner is-error">{cfgErr}</div> : null}
            {configRecords.length === 0 ? (
              <div className="ops-empty">No custom configurator overrides saved yet — the built-in catalogue options are active.</div>
            ) : (
              <ul className="ops-card-list">
                {configRecords.map((rec) => {
                  const key = `${rec.kind}:${rec.slug}`;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        className={`ops-list-card${selectedSlug === key ? " is-selected" : ""}`}
                        onClick={() => {
                          setSelectedSlug(key);
                          setForm(recordToForm(rec.draft));
                          setCfgOk("");
                        }}
                      >
                        <span className="ops-tag">{rec.kind === "configurator-group" ? "Group" : "Option"}</span>
                        <strong className="ops-card-title">{rec.draft?.name || rec.slug}</strong>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="ops-detail-pane">
            {!selectedRec ? (
              <div className="ops-empty">Choose a configurator group or option on the left to edit its name, price, or description.</div>
            ) : (
              <div className="ops-panel">
                {cfgOk ? <div className="ops-banner is-ok">{cfgOk}</div> : null}
                <h3 className="ops-panel-title">{selectedRec.draft?.name || selectedRec.slug}</h3>
                <div className="ops-form-grid">
                  <label className="ops-field">
                    <span>Display name</span>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </label>
                  <label className="ops-field">
                    <span>Group / category</span>
                    <input value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} placeholder="e.g. stocks, barrels, actions" />
                  </label>
                  <label className="ops-field">
                    <span>Brand</span>
                    <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. MDT, IBI, Grayboe" />
                  </label>
                  <label className="ops-field">
                    <span>Price (ZAR, optional)</span>
                    <input inputMode="decimal" value={form.priceZar} onChange={(e) => setForm({ ...form, priceZar: e.target.value })} placeholder="Leave blank if quoted" />
                  </label>
                  <label className="ops-field">
                    <span>Sort order</span>
                    <input inputMode="numeric" value={form.sort} onChange={(e) => setForm({ ...form, sort: e.target.value })} />
                  </label>
                  <label className="ops-field" style={{ justifyContent: "center" }}>
                    <span>Visibility</span>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
                      <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                      <span>Active in rifle configurator</span>
                    </label>
                  </label>
                </div>
                <label className="ops-field" style={{ marginTop: 12 }}>
                  <span>Description</span>
                  <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Plain-English description shown to clients…" />
                </label>
                <div className="ops-inline-row" style={{ marginTop: 14 }}>
                  <button type="button" className="ops-btn ops-btn-outline" disabled={cfgBusy} onClick={() => void saveConfigurator(false)}>Save draft</button>
                  <button type="button" className="ops-btn ops-btn-red" disabled={cfgBusy} onClick={() => void saveConfigurator(true)}>Publish</button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {sub === "build-preview" ? (
        <div role="tabpanel" className="ops-panel">
          <p className="ops-muted" style={{ marginBottom: 14 }}>
            This is the live rifle configurator clients see at <a href="/customise" target="_blank" rel="noreferrer">/customise</a>. Staff can build a rifle here to check options, but a staff sign-in cannot send a quote request.
          </p>
          <Suspense fallback={<p className="ops-muted">Loading live rifle configurator…</p>}>
            <CpqShell />
          </Suspense>
        </div>
      ) : null}

      {sub === "sa-usa" ? (
        <div role="tabpanel" className="ops-panel">
          <StaffLandedCost />
        </div>
      ) : null}
    </section>
  );
}

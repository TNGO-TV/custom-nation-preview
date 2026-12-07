import { lazy, Suspense, useEffect, useState } from "react";
import { ExternalLink, Globe, ShoppingBag, SlidersHorizontal, Tag } from "lucide-react";
import { PricesTab } from "@/components/prices-tab";
import { StaffLandedCost } from "@/components/staff-landed-cost";
import { formatStaffError, opsFetch } from "./operations-helpers";

const StoreTab = lazy(() => import("@/components/store-tab").then((m) => ({ default: m.StoreTab })));

type SubTab = "store" | "prices" | "configurator" | "sa-usa";

export function StorePricesView({ initialSub = "store" }: { initialSub?: SubTab }) {
  const [sub, setSub] = useState<SubTab>(initialSub);
  const [configRecords, setConfigRecords] = useState<any[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [draftJson, setDraftJson] = useState("");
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
          setDraftJson(JSON.stringify(list[0].draft, null, 2));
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
      const content = JSON.parse(draftJson);
      await opsFetch("/api/content", {
        method: "POST",
        body: JSON.stringify({ action: publish ? "publish" : "save", kind: rec.kind, slug: rec.slug, content }),
      });
      setCfgOk(publish ? "Configurator option published." : "Draft saved.");
    } catch (e) {
      setCfgErr(formatStaffError(e));
    } finally {
      setCfgBusy(false);
    }
  }

  return (
    <section className="ops-screen" aria-labelledby="ops-store-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-store-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Store &amp; Prices
          </h1>
          <p className="ops-sub">Individual Store components, Featured shelves, catalogue ZAR prices, configurator options, and SA–USA landed rates.</p>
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
            <p className="ops-muted">
              Staff can preview <a href="/customise" target="_blank" rel="noreferrer">/customise</a> to check options, but a staff sign-in cannot send a quote request.
            </p>
            {cfgErr ? <div className="ops-banner is-error">{cfgErr}</div> : null}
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
                        setDraftJson(JSON.stringify(rec.draft, null, 2));
                        setCfgOk("");
                      }}
                    >
                      <span className="ops-tag">{rec.kind}</span>
                      <strong className="ops-card-title">{rec.draft?.name || rec.slug}</strong>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="ops-detail-pane">
            <div className="ops-panel">
              {cfgOk ? <div className="ops-banner is-ok">{cfgOk}</div> : null}
              <label className="ops-field">
                <span>Selected configurator option JSON</span>
                <textarea rows={14} value={draftJson} onChange={(e) => setDraftJson(e.target.value)} style={{ fontFamily: "monospace", fontSize: 13 }} />
              </label>
              <div className="ops-inline-row" style={{ marginTop: 12 }}>
                <button type="button" className="ops-btn ops-btn-outline" disabled={cfgBusy} onClick={() => void saveConfigurator(false)}>Save draft</button>
                <button type="button" className="ops-btn ops-btn-red" disabled={cfgBusy} onClick={() => void saveConfigurator(true)}>Publish</button>
              </div>
            </div>
          </div>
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

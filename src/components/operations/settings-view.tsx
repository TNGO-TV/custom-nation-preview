import { useCallback, useEffect, useState } from "react";
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Save, Shield, History } from "lucide-react";
import { formatStaffError, opsFetch, shortDate } from "./operations-helpers";

type HealthCheck = { id: string; label: string; status: "working" | "not_configured" | "error"; detail: string };

export function SettingsView() {
  const [settings, setSettings] = useState<any>(null);
  const [staffEmails, setStaffEmails] = useState<string[]>([]);
  const [outbox, setOutbox] = useState<any[]>([]);
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, h, a] = await Promise.all([
        opsFetch<any>("/api/operations/settings"),
        opsFetch<{ checks: HealthCheck[] }>("/api/operations/health-check", { method: "POST", body: "{}" }),
        opsFetch<{ entries: any[] }>("/api/operations/audit?limit=60"),
      ]);
      setSettings(s.settings);
      setStaffEmails(s.staffEmails || []);
      setOutbox(s.outbox || []);
      setChecks(h.checks || []);
      setAudit(a.entries || []);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function save(patch: Record<string, unknown>, msg: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await opsFetch<{ settings: any }>("/api/operations/settings", {
        method: "POST",
        body: JSON.stringify(patch),
      });
      setSettings(res.settings);
      setNotice(msg);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ops-screen" aria-labelledby="ops-settings-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-settings-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Settings
          </h1>
          <p className="ops-sub">Connection checks, staff labels, EFT banking details for invoices, automation, and audit log.</p>
        </div>
        <button type="button" className="ops-btn ops-btn-outline" onClick={() => void loadAll()} disabled={loading}>
          <RefreshCw size={15} /> Run health checks
        </button>
      </header>

      {error ? (
        <div className="ops-banner is-error" role="alert">
          <span>{error}</span>
          <button type="button" className="ops-btn ops-btn-sm" onClick={() => void loadAll()}>Retry</button>
        </div>
      ) : null}
      {notice ? <div className="ops-banner is-ok" role="status">{notice}</div> : null}

      <div className="ops-stack">
        {/* Live Connection Health */}
        <section className="ops-panel">
          <h2 className="ops-panel-title"><Activity size={16} /> Connections Status</h2>
          <ul className="ops-health-grid">
            {checks.map((c) => (
              <li key={c.id} className={`ops-health-card is-${c.status}`}>
                <div className="ops-health-top">
                  {c.status === "working" ? (
                    <CheckCircle2 size={16} />
                  ) : c.status === "error" ? (
                    <XCircle size={16} />
                  ) : (
                    <AlertTriangle size={16} />
                  )}
                  <strong>{c.label}</strong>
                  <span className="ops-status-chip">{c.status.replace(/_/g, " ")}</span>
                </div>
                <p className="ops-muted">{c.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* EFT Banking Details (shown to signed-in clients on Store checkout & /account invoices) */}
        {settings ? (
          <form
            className="ops-panel ops-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ eft: settings.eft }, "EFT banking details saved.");
            }}
          >
            <h2 className="ops-panel-title ops-full">EFT Banking Details (Invoices &amp; Signed-in Store Checkout)</h2>
            <p className="ops-muted ops-full">
              Shown only to signed-in clients on their invoice &amp; checkout confirmation screen and included in invoice emails from sales@customnation.co.za. Never shown on public pages.
            </p>
            <label className="ops-field">
              <span>Bank name</span>
              <input value={settings.eft?.bankName || ""} onChange={(e) => setSettings({ ...settings, eft: { ...settings.eft, bankName: e.target.value } })} placeholder="e.g. FNB" />
            </label>
            <label className="ops-field">
              <span>Account holder name</span>
              <input value={settings.eft?.accountName || ""} onChange={(e) => setSettings({ ...settings, eft: { ...settings.eft, accountName: e.target.value } })} />
            </label>
            <label className="ops-field">
              <span>Account number</span>
              <input value={settings.eft?.accountNumber || ""} onChange={(e) => setSettings({ ...settings, eft: { ...settings.eft, accountNumber: e.target.value } })} />
            </label>
            <label className="ops-field">
              <span>Branch code</span>
              <input value={settings.eft?.branchCode || ""} onChange={(e) => setSettings({ ...settings, eft: { ...settings.eft, branchCode: e.target.value } })} />
            </label>
            <div className="ops-full">
              <button type="submit" className="ops-btn ops-btn-red" disabled={busy}><Save size={14} /> Save EFT details</button>
            </div>
          </form>
        ) : null}

        {/* Staff Users & Roles */}
        {settings ? (
          <section className="ops-panel">
            <h2 className="ops-panel-title"><Shield size={16} /> Staff access and role labels</h2>
            <p className="ops-muted" style={{ marginBottom: 12 }}>
              Role labels are informational only. Changing a label does not grant, restrict or revoke access.
              Staff access is controlled by <code>CUSTOM_NATION_ADMIN_EMAILS</code>. Licensing files open strictly for <strong>secure@customnation.co.za</strong>.
            </p>
            {!staffEmails.length ? <p className="ops-muted">No staff list was returned. Check the allowlist before relying on this view.</p> : null}
            <ul className="ops-simple-list">
              {staffEmails.map((email) => (
                <li key={email}>
                  <span>
                    <strong>{email}</strong>
                    {email === "secure@customnation.co.za" ? " · Licensing Vault Holder" : ""}
                  </span>
                  <select
                    className="ops-select"
                    aria-label={`Informational role label for ${email}`}
                    disabled={busy}
                    value={["Owner", "Editor", "Sales"].includes(settings.staffRoles?.[email]) ? settings.staffRoles[email] : ""}
                    onChange={(e) => {
                      const next = { ...(settings.staffRoles || {}), [email]: e.target.value };
                      void save({ staffRoles: next }, `Saved label for ${email}. Access is unchanged.`);
                    }}
                  >
                    <option value="" disabled>Unassigned</option>
                    <option value="Owner">Owner</option>
                    <option value="Sales">Sales</option>
                    <option value="Editor">Editor</option>
                  </select>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Invoice Rules & Outbox */}
        {settings ? (
          <form
            className="ops-panel ops-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ automation: settings.automation }, "Invoice & automation rules saved.");
            }}
          >
            <h2 className="ops-panel-title ops-full">Invoice &amp; Quote Automation</h2>
            <p className="ops-muted ops-full">Store checkout invoices are always single-ZAR tax-inclusive. Settings below apply to custom quote invoices.</p>
            <label className="ops-field">
              <span>Quote invoice tax (%)</span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={settings.automation?.invoiceTaxPercent ?? 0}
                onChange={(e) => setSettings({ ...settings, automation: { ...settings.automation, invoiceTaxPercent: Number(e.target.value) || 0 } })}
              />
            </label>
            <label className="ops-field">
              <span>Payment due days (0 = no due date)</span>
              <input
                type="number"
                min={0}
                value={settings.automation?.invoiceDueDays ?? 7}
                onChange={(e) => setSettings({ ...settings, automation: { ...settings.automation, invoiceDueDays: Number(e.target.value) || 0 } })}
              />
            </label>
            <div className="ops-full">
              <button type="submit" className="ops-btn ops-btn-outline" disabled={busy}><Save size={14} /> Save rules</button>
            </div>
            {outbox.length ? (
              <div className="ops-full" style={{ marginTop: 12 }}>
                <strong>USA PO Outbox ({outbox.length})</strong>
                <ul className="ops-simple-list" style={{ marginTop: 8 }}>
                  {outbox.slice(0, 10).map((job) => (
                    <li key={job.id}>
                      <span>{job.type} · {job.note || job.error || "Waiting"}</span>
                      <span className="ops-status-chip">{job.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </form>
        ) : null}

        {/* Audit Log */}
        <section className="ops-panel">
          <h2 className="ops-panel-title"><History size={16} /> Audit Log (Recent {audit.length})</h2>
          {audit.length === 0 ? (
            <p className="ops-muted">No changes recorded yet.</p>
          ) : (
            <div className="ops-table-wrap" tabIndex={0} role="region" aria-label="Audit log">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Who</th>
                    <th>Action</th>
                    <th>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((entry) => (
                    <tr key={entry.id}>
                      <td>{shortDate(entry.created_at)}</td>
                      <td>{entry.actor_email || entry.actor_name}</td>
                      <td><code>{entry.action}</code></td>
                      <td>{entry.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

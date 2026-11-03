import { useEffect, useState } from "react";
import { Check, Tag } from "lucide-react";
import { money } from "@/lib/workspace";

type PriceRow = { id: string; title: string; amount_cents: number; active: number; version: number; shelf: string; updated_at: string };

const SHELVES: Array<[string, string]> = [
  ["", "No shelf (price only)"],
  ["actions", "Actions"],
  ["barrels", "Barrels"],
  ["barreled-actions", "Barreled actions"],
  ["optics", "Optics"],
  ["suppressors", "Suppressors"],
  ["triggers", "Triggers"],
];

async function pricesRequest(body?: Record<string, unknown>) {
  const response = await fetch("/api/prices", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Prices are unavailable right now.");
  return json;
}

/**
 * Operations → Prices. The sales prices behind /usa, the shop shelves and the Go Custom "From" totals.
 * Sales price only (what the client pays, in rand). Never a cost or a formula.
 */
export function PricesTab({ setNotice, setError }: { setNotice: (value: string) => void; setError: (value: string) => void }) {
  const [rows, setRows] = useState<PriceRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", amount: "", shelf: "" });

  async function load() {
    const body = await pricesRequest();
    setRows(Array.isArray(body.prices) ? body.prices : []);
    setLoaded(true);
  }

  useEffect(() => {
    load().catch((err) => setError((err as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    try {
      await pricesRequest(body);
      await load();
      setNotice(done);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="settings-grid">
      <section className="settings-panel">
        <div className="eyebrow">ADD OR CHANGE A PRICE</div>
        <h3 style={{ marginTop: 12 }}>Sales prices</h3>
        <p className="field-help">
          These prices fill the /usa product tiles, the shop shelves and the Go Custom “From” totals. Use the product’s
          internal code. A product with no price shows “Price on request”. Saving an existing code updates it.
        </p>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            void (async () => {
              const ok = await run(
                { action: "save", code: form.code.trim(), name: form.name.trim(), amountZar: Number(form.amount || 0), shelf: form.shelf, active: true },
                "Price saved.",
              );
              if (ok) setForm({ code: "", name: "", amount: "", shelf: "" });
            })();
          }}
        >
          <label className="field">
            Product code
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} maxLength={80} required />
          </label>
          <label className="field">
            Product name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={180} required />
          </label>
          <label className="field">
            Sales price · ZAR
            <input inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" required />
          </label>
          <label className="field">
            Shop shelf
            <select value={form.shelf} onChange={(e) => setForm({ ...form, shelf: e.target.value })}>
              {SHELVES.map(([value, label]) => (
                <option key={value || "none"} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="button red" disabled={busy}>
            {busy ? "Saving…" : "Save price"}
            <Check size={17} />
          </button>
        </form>
      </section>
      <section className="settings-panel">
        <div className="eyebrow">PRICE LIST</div>
        <h3 style={{ marginTop: 12 }}>{rows.length ? `${rows.length} product${rows.length === 1 ? "" : "s"}` : "No prices yet"}</h3>
        {!loaded ? <p>Loading prices…</p> : null}
        <div className="staff-list" style={{ marginTop: 16 }}>
          {rows.map((row) => (
            <div className="staff-row" key={row.id} style={{ cursor: "default", opacity: row.active ? 1 : 0.55 }}>
              <span className="row-icon">
                <Tag size={19} />
              </span>
              <span className="row-primary">
                <strong>{row.title}</strong>
                <small>
                  {row.id}
                  {row.shelf ? ` · ${SHELVES.find(([value]) => value === row.shelf)?.[1] || row.shelf}` : ""} · version {row.version}
                </small>
              </span>
              <strong>{money(row.amount_cents)}</strong>
              <button
                className="button outline small"
                type="button"
                disabled={busy}
                onClick={() => setForm({ code: row.id, name: row.title, amount: (row.amount_cents / 100).toFixed(2), shelf: row.shelf || "" })}
              >
                Edit
              </button>
              <button
                className="button outline small"
                type="button"
                disabled={busy}
                onClick={() => void run({ action: row.active ? "deactivate" : "activate", code: row.id }, row.active ? "Price hidden." : "Price shown again.")}
              >
                {row.active ? "Hide" : "Show"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

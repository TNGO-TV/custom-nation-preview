import { useState } from "react";
import { Crosshair } from "lucide-react";
import { dateLabel, money } from "@/lib/workspace";

export function OpsQuoteRow({
  quote,
  busy,
  setBusy,
  reload,
  setNotice,
  setError,
}: {
  quote: any;
  busy: boolean;
  setBusy: (value: boolean) => void;
  reload: () => Promise<void>;
  setNotice: (value: string) => void;
  setError: (value: string) => void;
}) {
  const [amount, setAmount] = useState(quote.total_cents ? (quote.total_cents / 100).toFixed(2) : "");
  let items: { name: string }[] = [];
  try {
    items = JSON.parse(quote.line_items_json);
  } catch {
    items = [];
  }

  async function setStatus(status: string, totalCents?: number) {
    setBusy(true);
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-status",
          id: quote.id,
          status,
          ...(totalCents != null ? { totalCents } : {}),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      await reload();
      setNotice(
        status === "quoted"
          ? "Quotation sent to Zoho CRM."
          : status === "accepted"
            ? "Accepted. Zoho CRM invoice created."
            : "Quote status updated.",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="staff-row" style={{ cursor: "default", flexWrap: "wrap", alignItems: "flex-start" }}>
      <span className="row-icon">
        <Crosshair size={21} />
      </span>
      <span className="row-primary" style={{ flex: "1 1 240px" }}>
        <strong>{quote.full_name}</strong>
        <small>
          {quote.email} · {quote.phone} · {dateLabel(quote.created_at)}
        </small>
        <small style={{ display: "block", marginTop: 8 }}>
          {items.map((item) => item.name).join(" · ") || "Configuration saved"}
        </small>
      </span>
      <span className="badge">{quote.status}</span>
      <strong>{quote.total_cents > 0 ? money(quote.total_cents) : "Quoted later"}</strong>
      <div className="form-grid" style={{ flex: "1 1 100%", marginTop: 12 }}>
        {quote.status === "new" || quote.status === "reviewing" || quote.status === "quoted" ? (
          <label className="field">
            Quote amount · ZAR
            <input
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00 = Quoted later"
            />
          </label>
        ) : null}
        {quote.status === "new" || quote.status === "reviewing" ? (
          <button
            className="button red small"
            type="button"
            disabled={busy}
            onClick={() => void setStatus("quoted", Math.round(Number(amount || 0) * 100))}
          >
            Send quotation
          </button>
        ) : null}
        {quote.status !== "closed" ? (
          <button className="button outline small" type="button" disabled={busy} onClick={() => void setStatus("closed")}>
            Deny
          </button>
        ) : null}
        {quote.status === "quoted" || quote.status === "accepted" ? (
          <button className="button dark small" type="button" disabled={busy} onClick={() => void setStatus("accepted")}>
            Accept and open journey
          </button>
        ) : null}
      </div>
    </div>
  );
}

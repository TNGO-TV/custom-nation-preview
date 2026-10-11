import {
  useState,
  type FormEvent } from "react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";

/**
 * Brand-house quote. Same gate as Hardy, Kroseg, and MDT:
 * a signed-in client posts to /api/quote. No cart.
 */
export function HouseQuote({
  brandSlug,
  source,
  specFamily,
  models,
  builderHref = "/customise",
  builderLabel = "Build your rifle",
}: {
  brandSlug: string;
  source: string;
  specFamily: string;
  models: readonly string[];
  builderHref?: string;
  builderLabel?: string;
}) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const choices = [...new Set(models.map((item) => item.trim()).filter(Boolean))];
  const [model, setModel] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy) return;
    setBusy(true);
    setError("");
    const chosen = model || choices[0] || brandSlug;
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          brandSlug,
          specFamily,
          lines: [{ name: chosen, qty: 1 }],
          message: [`Model: ${chosen}`, note.trim() ? `Note: ${note.trim()}` : ""].filter(Boolean).join("\n"),
          acceptTerms: true,
          website: "",
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="house-quote" id="quote" aria-label="Request a quote">
      <h2>Request a quote</h2>
      {doneId ? (
        <p className="house-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          {choices.length ? (
            <label className="field">
              Model
              <select value={model} required onChange={(event) => setModel(event.target.value)}>
                <option value="">Choose a model</option>
                {choices.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="field">
              What you want quoted
              <input value={model} required maxLength={160} onChange={(event) => setModel(event.target.value)} />
            </label>
          )}
          <label className="field">
            Note
            <textarea value={note} rows={3} maxLength={2000} onChange={(event) => setNote(event.target.value)} />
          </label>
          {signedIn ? null : (
            <p className="house-quote-help">
              {user?.verified ? (
                <>
                  <Link href="/account">Confirm your WhatsApp number</Link> to submit.
                </>
              ) : (
                <>
                  <Link href="/account">Sign in</Link> to submit.
                </>
              )}
            </p>
          )}
          {error ? (
            <p className="house-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <div className="house-quote-actions">
            <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
              {busy ? "Sending…" : "Request a quote"}
            </button>
            <Link className="button outline" href={builderHref}>
              {builderLabel}
            </Link>
          </div>
        </form>
      )}
      {doneId ? (
        <p className="house-quote-help">
          <Link href={builderHref}>{builderLabel}</Link>
        </p>
      ) : null}
    </section>
  );
}

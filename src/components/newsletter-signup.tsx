import { useState, type FormEvent } from "react";
import { NEWSLETTER_SIGNUP_AVAILABLE } from "@/lib/coming-soon-gate";

export function NewsletterSignup({ compact = false }: { compact?: boolean }) {
  if (NEWSLETTER_SIGNUP_AVAILABLE) return <ConnectedNewsletterSignup compact={compact} />;
  return (
    <div className={`newsletter-signup${compact ? " compact" : ""}`}>
      {compact ? <strong>Newsletter</strong> : <h2>NEWSLETTER.</h2>}
      <p>Newsletter signup is not available yet.</p>
    </div>
  );
}

function ConnectedNewsletterSignup({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Could not add that address.");
      setMessage("You’re on the list. We will write when there is something worth sending.");
      setEmail("");
      setName("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`newsletter-signup${compact ? " compact" : ""}`} onSubmit={submit}>
      {compact ? <strong>Newsletter</strong> : <h2>NEWSLETTER.</h2>}
      <p>Factory notes and published specials. No weekly filler.</p>
      <div className="newsletter-fields">
        <label className="field">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
        </label>
        <label className="field">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <button className="button red" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Sign up"}
        </button>
      </div>
      {message ? <p className="notice success">{message}</p> : null}
      {error ? (
        <p className="notice error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

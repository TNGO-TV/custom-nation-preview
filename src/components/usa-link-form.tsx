import { useState, type FormEvent } from "react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";

/** SA–USA "send us a link" form. Goes through the general enquiry inbox (/api/enquiries) as an SA–USA request. */
export function UsaLinkForm() {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.email);
  const [id] = useState(() => crypto.randomUUID());
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setStatus("sending");
    setError("");
    const data = new FormData(form);
    const link = String(data.get("link") || "").trim();
    const quantity = String(data.get("quantity") || "1").trim();
    const note = String(data.get("note") || "").trim();
    if (!user?.email) {
      setStatus("idle");
      return;
    }
    const body = {
      id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      subject: "SA–USA: quote from a link",
      message: [`Product link: ${link}`, `Quantity: ${quantity}`, note ? `Note: ${note}` : ""].filter(Boolean).join("\n"),
      website: String(data.get("website") || ""),
      consent: true,
    };
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as { id?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "Your request could not be sent. Please try again.");
      setReference(payload.id || id);
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your request could not be sent. Please try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="usa-link-card" aria-live="polite">
        <h3 className="is-full">Request received.</h3>
        <p className="is-full">
          We will come back to you with a quote. Your reference: <strong>{reference}</strong>
        </p>
      </div>
    );
  }

  return (
    <form className="usa-link-card" onSubmit={onSubmit}>
      {status === "error" ? (
        <p className="notice error" role="alert">
          {error}
        </p>
      ) : null}
      <label className="usa-field is-full">
        <span>Product link</span>
        <input name="link" type="url" inputMode="url" placeholder="https://…" required maxLength={1000} />
      </label>
      <label className="usa-field">
        <span>Quantity</span>
        <input name="quantity" type="number" min={1} max={99} defaultValue={1} required />
      </label>
      <label className="usa-field is-full">
        <span>Note (optional)</span>
        <textarea name="note" rows={4} maxLength={1500} placeholder="Calibre, colour, anything we should know" />
      </label>
      <div className="enquiry-trap" aria-hidden="true">
        <label>
          Leave this field empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="usa-link-actions is-full">
        {signedIn ? (
          <button className="hb-button is-red" type="submit" disabled={status === "sending" || loading}>
            {status === "sending" ? "Sending…" : "Request a quote →"}
          </button>
        ) : (
          <Link className="hb-button is-red" href="/account">
            Sign in to submit.
          </Link>
        )}
      </div>
    </form>
  );
}

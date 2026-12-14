import { useEffect, useState, type FormEvent } from "react";

/** A quote handed over from a shoppable film: ?ref=<cart>&items=SKU:qty,SKU:qty (Zin.Zan quote stores). */
export function quoteFromSearch(search: string): { subject: string; message: string } | null {
  const params = new URLSearchParams(search);
  const lines = (params.get("items") || "")
    .split(",")
    .map((item) => /^([A-Za-z0-9._-]{1,64}):([1-9][0-9]{0,2})$/.exec(item.trim()))
    .filter((match): match is RegExpExecArray => match !== null)
    .slice(0, 20)
    .map((match) => `- ${match[1]} x ${match[2]}`);
  if (!lines.length) return null;
  const ref = /^[A-Za-z0-9-]{1,64}$/.test(params.get("ref") || "") ? params.get("ref") : "";
  const message = ["Please quote me for:", ...lines, ...(ref ? ["", `Cart reference: ${ref}`] : [])].join("\n");
  return { subject: "Quote", message };
}

export function GeneralEnquiryForm({
  embedded = false,
  compact = false,
  defaultSubject,
  subjectOptions,
}: {
  embedded?: boolean;
  compact?: boolean;
  defaultSubject?: string;
  /** Show "About" as a dropdown of these choices instead of a free-text subject. */
  subjectOptions?: string[];
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<{ subject: string; message: string } | null>(null);
  useEffect(() => {
    if (!compact) setQuote(quoteFromSearch(window.location.search));
  }, [compact]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setStatus("sending");
    setError("");
    const data = new FormData(form);
    const body = {
      id,
      name: String(data.get("name") || ""),
      email: String(data.get("email") || ""),
      phone: String(data.get("phone") || ""),
      subject: String(data.get("subject") || (compact ? defaultSubject || "Connection" : "")),
      message: String(data.get("message") || ""),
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
      if (!response.ok) throw new Error(payload.error || "Your message could not be sent. Please try again.");
      setReference(payload.id || id);
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message could not be sent. Please try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <section id="enquiry" className={compact ? "contact-enquiry is-compact" : "contact-enquiry"} aria-live="polite">
        <h2>Your message has been received.</h2>
        <p>
          Keep this reference for any follow-up: <strong>{reference}</strong>
        </p>
        <p>
          Or email <a href="mailto:sales@customnation.co.za">sales@customnation.co.za</a>.
        </p>
      </section>
    );
  }

  return (
    <section id="enquiry" className={compact ? "contact-enquiry is-compact" : "contact-enquiry"}>
      {embedded || compact ? null : <h2>Send a general enquiry</h2>}
      {embedded || compact ? null : (
        <p>Have a question that is not a rifle build? Leave it here. We reply to the email you give us.</p>
      )}
      {status === "error" ? (
        <p className="notice error" role="alert">
          {error}
        </p>
      ) : null}
      <form className="contact-enquiry-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label className="field">
            {compact ? "Name" : "NAME"}
            <input name="name" autoComplete="name" required minLength={2} maxLength={120} placeholder={compact ? undefined : "Your name"} />
          </label>
          <label className="field">
            {compact ? "Email" : "EMAIL"}
            <input name="email" type="email" autoComplete="email" required maxLength={254} placeholder={compact ? undefined : "you@example.com"} />
          </label>
          {compact ? <input type="hidden" name="subject" value={defaultSubject || "Connection"} /> : (
            <>
              <label className="field">
                {compact ? "Contact number" : "PHONE"}
                <input name="phone" type="tel" autoComplete="tel" maxLength={32} placeholder={compact ? undefined : "+27 …"} />
              </label>
              {subjectOptions?.length ? (
                <label className="field">
                  ABOUT
                  <select key={quote ? "quote" : "blank"} name="subject" required defaultValue={quote && subjectOptions.includes(quote.subject) ? quote.subject : ""}>
                    <option value="" disabled>
                      Choose…
                    </option>
                    {subjectOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="field">
                  Subject
                  <input key={quote ? "quote" : "blank"} name="subject" required minLength={2} maxLength={160} defaultValue={quote?.subject} />
                </label>
              )}
            </>
          )}
          <label className="field full">
            {compact ? "Note" : "MESSAGE"}
            <textarea key={quote ? "quote" : "blank"} defaultValue={quote?.message} name="message" required minLength={5} maxLength={3000} rows={compact ? 5 : undefined} placeholder={compact ? undefined : "How can we help?"} />
          </label>
        </div>
        <div className="enquiry-trap" aria-hidden="true">
          <label>
            Leave this field empty
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <div className="form-actions">
          <button className="button red" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : compact ? "Send message" : "Send message →"}
          </button>
          {compact ? null : (
            <span className="field-help">
              We reply from <a href="mailto:sales@customnation.co.za">sales@customnation.co.za</a>
            </span>
          )}
        </div>
      </form>
      <noscript>
        <p>Please enable JavaScript to use this form, or email sales@customnation.co.za.</p>
      </noscript>
    </section>
  );
}

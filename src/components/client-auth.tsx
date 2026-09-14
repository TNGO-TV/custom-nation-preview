import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@/components/site-chrome";

export type ClientSession = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  phone_verified: boolean;
};

export function useClientSession() {
  const [user, setUser] = useState<ClientSession | null>(null);
  const [loading, setLoading] = useState(true);
  async function refresh() {
    const response = await fetch("/api/auth/me");
    const json = await response.json();
    setUser(json.user || null);
    setLoading(false);
    return json.user || null;
  }
  useEffect(() => {
    void refresh();
  }, []);
  return { user, loading, refresh, setUser };
}

export function ClientAuthGate({ children, onReady }: { children: ReactNode; onReady?: (user: ClientSession) => void }) {
  const { user, loading, refresh } = useClientSession();
  useEffect(() => {
    if (user?.phone_verified) onReady?.(user);
  }, [user, onReady]);
  if (loading) return <div className="wrap loading-panel">Checking your details…</div>;
  if (user?.phone_verified) return <>{children}</>;
  return <SignupVerify onDone={() => void refresh()} existing={user} />;
}

function SignupVerify({ onDone, existing }: { onDone: () => void; existing: ClientSession | null }) {
  const [mode, setMode] = useState<"signup" | "login" | "code">(existing && !existing.phone_verified ? "code" : "signup");
  const [fullName, setFullName] = useState(existing?.name || "");
  const [email, setEmail] = useState(existing?.email || "");
  const [phone, setPhone] = useState(existing?.phone || "");
  const [city, setCity] = useState(existing?.city || "");
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [code, setCode] = useState("");
  const [previewCode, setPreviewCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function post(url: string, body: Record<string, string>) {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Please try again.");
    return json;
  }

  const channelLabel = channel === "whatsapp" ? "WhatsApp" : "SMS";

  return (
    <div className="wrap configurator">
      <div className="configurator-complete" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="eyebrow">
          <span className="red-line" />
          VERIFIED CLIENTS ONLY
        </div>
        <h2>{mode === "login" ? "SIGN IN." : mode === "code" ? "VERIFY YOUR MOBILE." : "REGISTER TO BUILD."}</h2>
        <p>
          {mode === "code"
            ? `Enter the 6-digit code we send on ${channelLabel}. This is firearms — a verified mobile is required.`
            : "Register with your full details, then verify your mobile by WhatsApp or SMS before you can build or request a quote."}
        </p>
        {error ? (
          <div className="notice error" role="alert">
            {error}
          </div>
        ) : null}
        {previewCode ? (
          <div className="notice">
            Preview only — WhatsApp/SMS is not connected yet. Your test code is <strong>{previewCode}</strong>
          </div>
        ) : null}

        {mode !== "code" && (
          <div className="configurator-family" role="group" aria-label="How should we send the code?" style={{ marginBottom: 20 }}>
            <button type="button" className={channel === "whatsapp" ? "selected" : ""} onClick={() => setChannel("whatsapp")}>
              WhatsApp
            </button>
            <button type="button" className={channel === "sms" ? "selected" : ""} onClick={() => setChannel("sms")}>
              SMS
            </button>
          </div>
        )}

        {mode === "signup" && (
          <form
            className="studio-fields"
            onSubmit={(e) => {
              e.preventDefault();
              void (async () => {
                setBusy(true);
                setError("");
                try {
                  const json = await post("/api/auth/register", { fullName, email, phone, city, channel });
                  setPreviewCode(json.previewCode || "");
                  setMode("code");
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <label className="field">
              Full name
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
            </label>
            <label className="field">
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </label>
            <label className="field">
              Mobile (South Africa)
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="082 000 0000" />
            </label>
            <label className="field">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
            </label>
            <button className="button red" disabled={busy} type="submit">
              {busy ? "Sending code…" : `Send code on ${channelLabel}`}
            </button>
            <button className="text-link" type="button" onClick={() => setMode("login")}>
              Already registered? Sign in
            </button>
          </form>
        )}

        {mode === "login" && (
          <form
            className="studio-fields"
            onSubmit={(e) => {
              e.preventDefault();
              void (async () => {
                setBusy(true);
                setError("");
                try {
                  const json = await post("/api/auth/otp", { phone, channel });
                  setPreviewCode(json.previewCode || "");
                  setMode("code");
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <label className="field">
              Mobile
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
            </label>
            <button className="button red" disabled={busy} type="submit">
              {busy ? "Sending…" : `Send code on ${channelLabel}`}
            </button>
            <button className="text-link" type="button" onClick={() => setMode("signup")}>
              New client? Register
            </button>
          </form>
        )}

        {mode === "code" && (
          <form
            className="studio-fields"
            onSubmit={(e) => {
              e.preventDefault();
              void (async () => {
                setBusy(true);
                setError("");
                try {
                  await post("/api/auth/verify", { phone, code });
                  onDone();
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <label className="field">
              6-digit code
              <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required inputMode="numeric" autoComplete="one-time-code" />
            </label>
            <button className="button red" disabled={busy || code.length !== 6} type="submit">
              {busy ? "Checking…" : "Verify mobile"}
            </button>
          </form>
        )}
        <p className="field-help" style={{ marginTop: 18 }}>
          Questions? <Link href="/contact">Contact the team</Link>
        </p>
      </div>
    </div>
  );
}

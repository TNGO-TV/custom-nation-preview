import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@/components/site-chrome";

export type ClientSession = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  verified: boolean;
  /** Alias of `verified`, kept for older components. */
  phone_verified: boolean;
};

export function useClientSession() {
  const [user, setUser] = useState<ClientSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function refresh() {
    setError("");
    try {
      const response = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
      const json = (await response.json().catch(() => ({}))) as { user?: ClientSession | null };
      if (!response.ok) throw new Error("We couldn’t check your sign-in. Please try again.");
      setUser(json.user || null);
      return json.user || null;
    } catch (err) {
      setUser(null);
      setError(err instanceof Error ? err.message : "We couldn’t check your sign-in. Please try again.");
      return null;
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return { user, loading, error, refresh, setUser };
}

export async function signOutClient() {
  await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => undefined);
  window.location.assign("/account");
}

export function ClientAuthGate({ children, onReady }: { children: ReactNode; onReady?: (user: ClientSession) => void }) {
  const { user, loading, error, refresh } = useClientSession();
  useEffect(() => {
    if (user?.verified) onReady?.(user);
  }, [user, onReady]);
  if (loading) return <div className="wrap loading-panel">Checking your details…</div>;
  if (user?.verified) return <>{children}</>;
  return (
    <>
      {error ? (
        <div className="wrap notice error" role="alert" style={{ marginTop: 24 }}>
          {error}{" "}
          <button className="text-link" type="button" onClick={() => void refresh()}>
            Try again
          </button>
        </div>
      ) : null}
      <SignupVerify onDone={() => void refresh()} />
    </>
  );
}

type Mode = "signup" | "login" | "code";

async function post(url: string, body: Record<string, unknown>) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await response.json().catch(() => ({}))) as { error?: string; sentTo?: string };
  if (!response.ok) throw new Error(json.error || "Please try again.");
  return json;
}

function SignupVerify({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [flow, setFlow] = useState<"signup" | "login">("signup");

  function run(task: () => Promise<void>) {
    return (event?: { preventDefault: () => void }) => {
      event?.preventDefault();
      void (async () => {
        setBusy(true);
        setError("");
        setNotice("");
        try {
          await task();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      })();
    };
  }

  const sendLoginCode = async () => {
    const json = await post("/api/auth/code", { email });
    setSentTo(json.sentTo || email);
    setCode("");
    setFlow("login");
    setMode("code");
  };

  const sendRegisterCode = async () => {
    const json = await post("/api/auth/register", { fullName, email, phone, city, consent });
    setSentTo(json.sentTo || email);
    setCode("");
    setFlow("signup");
    setMode("code");
  };

  return (
    <div className="wrap configurator">
      <div className="configurator-complete" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="eyebrow">
          <span className="red-line" />
          VERIFIED CLIENTS ONLY
        </div>
        <h2>{mode === "login" ? "SIGN IN." : mode === "code" ? "CHECK YOUR EMAIL." : "REGISTER TO BUILD."}</h2>
        <p>
          {mode === "code"
            ? `We emailed a 6-digit code to ${sentTo}. It expires in 15 minutes. Check your spam folder if it isn’t there.`
            : mode === "login"
              ? "Enter the email address on your account and we’ll email you a sign-in code."
              : "Register with your details. We’ll email you a code to confirm your address before you can build or request a quote."}
        </p>
        {error ? (
          <div className="notice error" role="alert">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="notice success" role="status">
            {notice}
          </div>
        ) : null}

        {mode === "signup" && (
          <form
            className="studio-fields"
            onSubmit={run(sendRegisterCode)}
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
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="082 000 0000" inputMode="tel" />
            </label>
            <label className="field">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
            </label>
            <label className="field enquiry-consent">
              <span>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /> I agree that Custom Nation
                may keep these details to run my account, quotes and orders. <a href="/privacy">Privacy notice</a>.
              </span>
            </label>
            <button className="button red" disabled={busy} type="submit">
              {busy ? "Sending code…" : "Email me a code"}
            </button>
            <button className="text-link" type="button" onClick={() => { setError(""); setMode("login"); }}>
              Already registered? Sign in
            </button>
          </form>
        )}

        {mode === "login" && (
          <form className="studio-fields" onSubmit={run(sendLoginCode)}>
            <label className="field">
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </label>
            <button className="button red" disabled={busy} type="submit">
              {busy ? "Sending…" : "Email me a code"}
            </button>
            <button className="text-link" type="button" onClick={() => { setError(""); setMode("signup"); }}>
              New client? Register
            </button>
          </form>
        )}

        {mode === "code" && (
          <form
            className="studio-fields"
            onSubmit={run(async () => {
              await post("/api/auth/verify", { email, code });
              onDone();
            })}
          >
            <label className="field">
              6-digit code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
              />
            </label>
            <button className="button red" disabled={busy || code.length !== 6} type="submit">
              {busy ? "Checking…" : "Confirm and continue"}
            </button>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <button
                className="text-link"
                type="button"
                disabled={busy}
                onClick={run(async () => {
                  await (flow === "signup" ? sendRegisterCode() : sendLoginCode());
                  setNotice("A new code is on its way.");
                })}
              >
                Send a new code
              </button>
              <button className="text-link" type="button" onClick={() => { setError(""); setMode(flow); }}>
                Use a different email
              </button>
            </div>
          </form>
        )}
        <p className="field-help" style={{ marginTop: 18 }}>
          Questions? <Link href="/contact">Contact the team</Link> or call +27 68 637 3249.
        </p>
      </div>
    </div>
  );
}

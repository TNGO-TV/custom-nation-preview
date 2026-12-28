import "../styles/sign-in-dialog.css";
import * as Dialog from "@radix-ui/react-dialog";
import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { EyebrowPipe } from "@/components/eyebrow-pipe";
import { safeNext } from "@/lib/safe-next";

/** Fired after a sign-in or WhatsApp confirmation, so every form on the page re-checks the session. */
const AUTH_CHANGED = "cn-auth-changed";
/** Opens the sign-in dialog over the current page (nothing the client chose is lost). */
const OPEN_SIGN_IN = "cn-open-sign-in";
const KNOWN_CLIENT = "cn_known_client";

function rememberClient() {
  try {
    window.localStorage.setItem(KNOWN_CLIENT, "1");
  } catch {
    /* private mode: fine */
  }
}

function knownClient(): boolean {
  try {
    return window.localStorage.getItem(KNOWN_CLIENT) === "1";
  } catch {
    return false;
  }
}

function announceSignIn() {
  rememberClient();
  window.dispatchEvent(new Event(AUTH_CHANGED));
}

export function openSignIn() {
  window.dispatchEvent(new Event(OPEN_SIGN_IN));
}


function here(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

/** "Sign in" link on quote forms: opens the dialog in place; a new tab / no-JS falls back to /account?next=. */
export function SignInLink({ className, children }: { className?: string; children: ReactNode }) {
  const [href, setHref] = useState("/account");
  useEffect(() => setHref(`/account?next=${encodeURIComponent(here())}`), []);
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    openSignIn();
  }
  return (
    <a className={className} href={href} onClick={open}>
      {children}
    </a>
  );
}

export type ClientSession = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  verified: boolean;
  /** True once WhatsApp codes are switched on for the site. */
  whatsappRequired?: boolean;
  whatsappVerified?: boolean;
  /** Ready to request quotes: email confirmed, plus WhatsApp when it is switched on. */
  phone_verified: boolean;
};

export function useClientSession() {
  const [user, setUser] = useState<ClientSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // An earlier read must never restore a superseded account or error.
  const sessionRead = useRef(0);
  async function refresh() {
    const read = ++sessionRead.current;
    setError("");
    try {
      const response = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
      const json = (await response.json().catch(() => ({}))) as { user?: ClientSession | null };
      if (read !== sessionRead.current) return null;
      if (!response.ok) throw new Error("We couldn’t check your sign-in. Please try again.");
      setUser(json.user || null);
      return json.user || null;
    } catch (err) {
      if (read !== sessionRead.current) return null;
      setUser(null);
      setError(err instanceof Error ? err.message : "We couldn’t check your sign-in. Please try again.");
      return null;
    } finally {
      if (read === sessionRead.current) setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
    const again = () => void refresh();
    window.addEventListener(AUTH_CHANGED, again);
    return () => {
      sessionRead.current += 1;
      window.removeEventListener(AUTH_CHANGED, again);
    };
  }, []);
  return { user, loading, error, refresh, setUser };
}

/** Session plus a way to open the site-wide sign-in dialog (mounted once in __root). */
export function useClientAuth() {
  const { user, loading, refresh } = useClientSession();
  function openAuth(_options?: { returnTo?: string }) {
    openSignIn();
  }
  return { user, loading, refresh, openAuth };
}

/** Link shown on quote forms when the visitor can't request quotes yet. */
export function QuoteGateLink({ user, children = "to submit." }: { user: ClientSession | null; children?: string }) {
  return (
    <>
      <SignInLink>{user?.verified ? "Confirm your WhatsApp number" : "Sign in"}</SignInLink> {children}
    </>
  );
}

export async function signOutClient(onFailure: (message: string) => void = (message) => window.alert(message)) {
  try {
    const response = await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    if (response.ok && (await response.json())?.ok === true) {
      window.location.assign("/account");
      return;
    }
  } catch {
    // A missing response is not proof of session revocation.
  }
  onFailure("We couldn’t confirm sign-out. You may still be signed in. Please try again.");
}

export function ClientAuthGate({ children, onReady }: { children: ReactNode; onReady?: (user: ClientSession) => void }) {
  const { user, loading, error, refresh } = useClientSession();
  useEffect(() => {
    if (user?.verified) onReady?.(user);
  }, [user, onReady]);
  // Came from a quote form (/account?next=…): go straight back once signed in and confirmed.
  useEffect(() => {
    if (!user?.verified || (user.whatsappRequired && !user.whatsappVerified)) return;
    const next = safeNext(new URLSearchParams(window.location.search).get("next"));
    if (next) window.location.replace(next);
  }, [user]);
  if (loading) return <div className="wrap loading-panel">Checking your details…</div>;
  if (user?.verified && user.whatsappRequired && !user.whatsappVerified) {
    return <WhatsAppVerify user={user} onDone={() => void refresh()} />;
  }
  if (user?.verified) return <Fragment key={user.id || user.email}>{children}</Fragment>;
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
      <SignupVerify initialMode="login" onDone={() => { announceSignIn(); void refresh(); }} />
    </>
  );
}

/**
 * Sign-in dialog over the current page (mounted once in the root layout). Quote forms open it with
 * openSignIn(), so the client keeps their place and every choice they made. Closes itself once the
 * client can request quotes (email confirmed, plus WhatsApp when that is switched on).
 */
export function SignInDialog() {
  const [open, setOpen] = useState(false);
  const [firstMode, setFirstMode] = useState<Mode>("signup");
  const { user, loading, refresh } = useClientSession();
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const show = () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && !active.closest(".cn-signin-dialog")) opener.current = active;
      setFirstMode(knownClient() ? "login" : "signup");
      setOpen(true);
      void refresh();
    };
    window.addEventListener(OPEN_SIGN_IN, show);
    return () => window.removeEventListener(OPEN_SIGN_IN, show);
  }, []);
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("cn-dialog-open");
    return () => {
      document.documentElement.classList.remove("cn-dialog-open");
    };
  }, [open]);
  const ready = Boolean(user?.phone_verified);
  useEffect(() => {
    if (open && ready) setOpen(false);
  }, [open, ready]);
  if (!open) return null;
  const needsWhatsApp = Boolean(user?.verified && user.whatsappRequired && !user.whatsappVerified);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="cn-signin-backdrop">
          <Dialog.Content
            className="cn-signin-dialog"
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
            }}
          >
            <Dialog.Title hidden>Sign in to Custom Nation</Dialog.Title>
            <button className="cn-signin-close" type="button" aria-label="Close" onClick={() => setOpen(false)}>
              ×
            </button>
            {loading && !user ? (
              <p className="cn-signin-loading">Checking your details…</p>
            ) : needsWhatsApp && user ? (
              <WhatsAppVerify user={user} onDone={() => announceSignIn()} />
            ) : (
              <SignupVerify initialMode={firstMode} onDone={() => announceSignIn()} />
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}


type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};

let turnstileScript: Promise<TurnstileApi | null> | null = null;
function loadTurnstile(): Promise<TurnstileApi | null> {
  const w = window as unknown as { turnstile?: TurnstileApi };
  if (w.turnstile) return Promise.resolve(w.turnstile);
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => resolve(w.turnstile || null);
      script.onerror = () => {
        turnstileScript = null;
        resolve(null);
      };
      document.head.appendChild(script);
    });
  }
  return turnstileScript;
}

/**
 * Cloudflare Turnstile bot check. Off (no widget, token "") until the Worker has the Turnstile keys.
 * Each token is single-use: call reset() after every request that sent it.
 */
function useTurnstile() {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [token, setToken] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/auth/config", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : {}))
      .then((json: { turnstileSiteKey?: string | null }) => {
        if (live) setSiteKey(json.turnstileSiteKey || null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (live) setConfigLoaded(true);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!siteKey || !box.current) return;
    let api: TurnstileApi | null = null;
    let cancelled = false;
    void loadTurnstile().then((loaded) => {
      if (cancelled || !box.current) return;
      if (!loaded) {
        setFailed(true);
        return;
      }
      api = loaded;
      widget.current = loaded.render(box.current, {
        sitekey: siteKey,
        theme: "light",
        callback: (value: string) => {
          setFailed(false);
          setToken(value);
        },
        "expired-callback": () => setToken(""),
        // Turnstile retries transient errors itself; only a script that never loads counts as failed.
        "error-callback": () => setToken(""),
      });
    });
    return () => {
      cancelled = true;
      if (api && widget.current) api.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey]);
  return {
    required: Boolean(siteKey),
    token,
    failed,
    // Not ready until we know whether the check is on; then either off, or passed.
    ready: configLoaded && (!siteKey || Boolean(token)),
    box,
    reset() {
      setToken("");
      const w = window as unknown as { turnstile?: TurnstileApi };
      if (widget.current) w.turnstile?.reset(widget.current);
    },
  };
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

function SignupVerify({ onDone, initialMode = "signup" }: { onDone: () => void; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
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
  const human = useTurnstile();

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
    if (!human.ready) throw new Error("Please complete the security check first.");
    const json = await post("/api/auth/code", { email, turnstile: human.token }).finally(() => human.reset());
    setSentTo(json.sentTo || email);
    setCode("");
    setFlow("login");
    setMode("code");
  };

  const sendRegisterCode = async () => {
    if (!human.ready) throw new Error("Please complete the security check first.");
    const json = await post("/api/auth/register", { fullName, email, phone, city, consent, turnstile: human.token })
      .catch((err: Error) => {
        // Returning client on the register form: take them to sign-in with their email filled in.
        if (/already has an account/i.test(err.message)) {
          setMode("login");
          throw new Error("You already have an account with this email. Tap “Email me a code” to sign in.");
        }
        throw err;
      })
      .finally(() => human.reset());
    setSentTo(json.sentTo || email);
    setCode("");
    setFlow("signup");
    setMode("code");
  };

  return (
    <div className="wrap configurator">
      <div className="configurator-complete" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="eyebrow">
          <EyebrowPipe />
          VERIFIED CLIENTS ONLY
        </div>
        <h2>{mode === "login" ? "SIGN IN." : mode === "code" ? "CHECK YOUR EMAIL." : "REGISTER TO BUILD."}</h2>
        <p>
          {mode === "code"
            ? `We emailed a 6-digit code to ${sentTo}. It expires in 15 minutes.`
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
              WhatsApp number (South Africa)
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
            <button className="button red" disabled={busy || !human.ready} type="submit">
              {busy ? "Sending code…" : "Email me a code"}
            </button>
            <p className="cn-signin-switch">
              Already registered?{" "}
              <button className="text-link" type="button" onClick={() => { setError(""); setMode("login"); }}>
                Sign in instead
              </button>
            </p>
          </form>
        )}

        {mode === "login" && (
          <form className="studio-fields" onSubmit={run(sendLoginCode)}>
            <label className="field">
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </label>
            <button className="button red" disabled={busy || !human.ready} type="submit">
              {busy ? "Sending…" : "Email me a code"}
            </button>
            <p className="cn-signin-switch">
              New to Custom Nation?{" "}
              <button className="text-link" type="button" onClick={() => { setError(""); setMode("signup"); }}>
                Register here
              </button>
            </p>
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
            <p className="field-help">
              Not there after a minute? Check your spam and Promotions folders for an email from Custom Nation, then send a
              new code below.
            </p>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <button
                className="text-link"
                type="button"
                disabled={busy || !human.ready}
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
        <div ref={human.box} className="turnstile-box" style={{ marginTop: human.required ? 18 : 0 }} />
        {human.failed ? (
          <p className="field-help" role="alert">
            The security check couldn’t load. Refresh the page, or contact the team on +27 68 637 3249.
          </p>
        ) : null}
        <p className="field-help" style={{ marginTop: 18 }}>
          Questions? <a href="mailto:sales@customnation.co.za">Contact the team</a> or call +27 68 637 3249.
        </p>
      </div>
    </div>
  );
}

/** Second step once WhatsApp codes are on: confirm the number with a code sent on WhatsApp. */
function WhatsAppVerify({ user, onDone }: { user: ClientSession; onDone: () => void }) {
  const [phone, setPhone] = useState(user.phone ? `0${user.phone.replace(/^27/, "")}` : "");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function send(event?: { preventDefault: () => void }) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const json = await post("/api/auth/whatsapp/send", { phone });
      setSentTo(json.sentTo || phone);
      setCode("");
      if (sentTo) setNotice("A new code is on its way.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: { preventDefault: () => void }) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await post("/api/auth/whatsapp/verify", { code });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap configurator">
      <div className="configurator-complete" style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="eyebrow">
          <EyebrowPipe />
          ONE LAST STEP
        </div>
        <h2>{sentTo ? "CHECK WHATSAPP." : "CONFIRM YOUR WHATSAPP."}</h2>
        <p>
          {sentTo
            ? `We sent a 6-digit code to ${sentTo} on WhatsApp. It expires in 15 minutes.`
            : `Thanks ${user.name.split(" ")[0] || ""}, your email is confirmed. We confirm every client’s WhatsApp number before quotes and orders, so we can reach you about your build.`}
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
        {!sentTo ? (
          <form className="studio-fields" onSubmit={send}>
            <label className="field">
              WhatsApp number (South Africa)
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="082 000 0000" inputMode="tel" />
            </label>
            <button className="button red" disabled={busy} type="submit">
              {busy ? "Sending…" : "Send me a WhatsApp code"}
            </button>
          </form>
        ) : (
          <form className="studio-fields" onSubmit={confirm}>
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
              <button className="text-link" type="button" disabled={busy} onClick={() => void send()}>
                Send a new code
              </button>
              <button className="text-link" type="button" onClick={() => { setSentTo(""); setError(""); setNotice(""); }}>
                Use a different number
              </button>
            </div>
          </form>
        )}
        <p className="field-help" style={{ marginTop: 18 }}>
          Questions? <a href="mailto:sales@customnation.co.za">Contact the team</a> or call +27 68 637 3249.{" "}
          <button className="text-link" type="button" onClick={() => void signOutClient(setError)}>
            Sign out
          </button>
        </p>
      </div>
    </div>
  );
}

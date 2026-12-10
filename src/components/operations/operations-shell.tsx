import { lazy, Suspense, useEffect, useState } from "react";
import { Inbox, Package, Truck, Users, FileText, Globe, ShoppingBag, Settings2, ArrowLeft, LogOut } from "lucide-react";
import { OPERATIONS_NAV, type OperationsTabId } from "./operations-helpers";
import { InboxView } from "./inbox-view";
import { OrdersView } from "./orders-view";
import { JourneysView } from "./journeys-view";
import { ClientsView } from "./clients-view";
import { DocumentsView } from "./documents-view";
import { StorePricesView } from "./store-prices-view";
import { SettingsView } from "./settings-view";
import "@/styles/operations-v2.css";

const CmsStudio = lazy(() =>
  import("@/components/cms/cms-studio")
    .then((m) => ({ default: m.CmsStudio }))
    .catch(() => ({
      default: () => (
        <section className="ops-screen">
          <h1 className="ops-title"><span className="ops-pipe">|</span> Website</h1>
          <p className="ops-muted">Website CMS loading…</p>
        </section>
      ),
    })),
);

const ICONS = {
  inbox: Inbox,
  orders: Package,
  journeys: Truck,
  clients: Users,
  documents: FileText,
  website: Globe,
  store: ShoppingBag,
  settings: Settings2,
} as const;

type StaffUser = { name?: string; email?: string };
type SessionState = { status: "checking" } | { status: "signed-in"; user: StaffUser } | { status: "error"; message: string };

const STAFF_SIGN_IN = "/auth/staff";

/** Leave Operations for staff sign-in with a full page load (the server owns the Google sign-in). */
function goToStaffSignIn() {
  window.location.replace(STAFF_SIGN_IN);
}

/**
 * Nothing in Operations renders until the staff session is confirmed. Opening /operations by
 * a client-side link skips the server's 303, so the shell checks for itself and sends anyone
 * without a staff session to sign in.
 */
export function OperationsShell() {
  const [session, setSession] = useState<SessionState>({ status: "checking" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/staff/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) return goToStaffSignIn();
        const body = (await response.json().catch(() => ({}))) as { user?: StaffUser; error?: string };
        if (!response.ok || !body.user) {
          setSession({ status: "error", message: body.error || "Operations could not confirm your staff sign-in." });
          return;
        }
        setSession({ status: "signed-in", user: body.user });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSession({ status: "error", message: "Operations could not reach the server." });
      });
    return () => controller.abort();
  }, []);

  // Any later 401 (session expired while working) also goes back to sign-in instead of an error box.
  useEffect(() => {
    if (session.status !== "signed-in") return;
    const original = window.fetch;
    window.fetch = async (...args) => {
      const response = await original(...args);
      const url = typeof args[0] === "string" ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url;
      if (response.status === 401 && /\/api\//.test(url) && !/\/api\/(client|account)/.test(url)) goToStaffSignIn();
      return response;
    };
    return () => {
      window.fetch = original;
    };
  }, [session.status]);

  if (session.status !== "signed-in") {
    return (
      <main className="ops-gate" aria-live="polite">
        <p className="ops-gate-brand">CUSTOM NATION · OPERATIONS</p>
        {session.status === "checking" ? (
          <p>Checking your staff sign-in…</p>
        ) : (
          <>
            <p role="alert">{session.message}</p>
            <p>
              <a className="button" href={STAFF_SIGN_IN}>Sign in to Operations</a>
            </p>
          </>
        )}
      </main>
    );
  }
  return <SignedInOperations user={session.user} />;
}

function SignedInOperations({ user }: { user: StaffUser }) {
  const [tab, setTab] = useState<OperationsTabId>("inbox");
  const [storeSub, setStoreSub] = useState<"store" | "prices" | "configurator" | "sa-usa">("store");
  const [activeOrderId, setActiveOrderId] = useState("");
  const [activeClientId, setActiveClientId] = useState("");
  const [activeJourneyId, setActiveJourneyId] = useState("");
  const [inboxCount, setInboxCount] = useState(0);
  const [activeJourneysCount, setActiveJourneysCount] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const rawTab = params.get("tab");
    const mappedTab = (rawTab === "deliveries" ? "journeys" : rawTab === "quotes" ? "orders" : rawTab) as OperationsTabId | null;
    if (mappedTab && OPERATIONS_NAV.some((n) => n.id === mappedTab)) setTab(mappedTab);
    const sub = params.get("sub");
    if (sub === "store" || sub === "prices" || sub === "configurator" || sub === "sa-usa") setStoreSub(sub);
    const ord = params.get("order");
    if (ord) setActiveOrderId(ord);
    const cli = params.get("client");
    if (cli) setActiveClientId(cli);
    const jrn = params.get("journey");
    if (jrn) setActiveJourneyId(jrn);
  }, []);

  function selectTab(next: OperationsTabId) {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  }

  function openOrder(orderId: string) {
    setActiveOrderId(orderId);
    selectTab("orders");
  }

  function openClient(clientId: string) {
    setActiveClientId(clientId);
    selectTab("clients");
  }

  function openJourney(journeyId: string) {
    setActiveJourneyId(journeyId);
    selectTab("journeys");
  }

  return (
    <div className="ops-shell">
      <a className="skip-link" href="#ops-main">Skip to Operations</a>
      <aside className="ops-sidebar" aria-label="Operations navigation">
        <div className="ops-brand">
          <a href="/" className="ops-logo">
            <strong>CUSTOM NATION</strong>
            <span>Operations</span>
          </a>
        </div>
        <nav className="ops-nav">
          {OPERATIONS_NAV.map((item) => {
            const Icon = ICONS[item.id];
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`ops-nav-item${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => selectTab(item.id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === "inbox" && inboxCount > 0 ? <span className="ops-badge">{inboxCount}</span> : null}
                {item.id === "journeys" && activeJourneysCount > 0 ? <span className="ops-badge">{activeJourneysCount}</span> : null}
              </button>
            );
          })}
        </nav>
        <div className="ops-sidebar-foot">
          {user.email ? <p className="ops-signed-in">{user.name || user.email}</p> : null}
          <form action="/auth/staff/sign-out" method="post">
            <button type="submit" className="ops-back-link ops-sign-out">
              <LogOut size={14} aria-hidden="true" /> Sign out
            </button>
          </form>
          <a href="/" className="ops-back-link">
            <ArrowLeft size={14} /> Public website
          </a>
        </div>
      </aside>

      <main id="ops-main" className="ops-main">
        {tab === "inbox" ? (
          <InboxView onCountChange={setInboxCount} onOpenOrder={openOrder} onOpenClient={openClient} />
        ) : null}
        {tab === "orders" ? (
          <OrdersView initialOrderId={activeOrderId} onOpenClient={openClient} onOpenJourney={openJourney} />
        ) : null}
        {tab === "journeys" ? (
          <JourneysView
            initialJourneyId={activeJourneyId}
            onCountChange={setActiveJourneysCount}
            onOpenOrder={openOrder}
            onOpenClient={openClient}
          />
        ) : null}
        {tab === "clients" ? (
          <ClientsView initialClientId={activeClientId} onOpenOrder={openOrder} onOpenJourney={openJourney} />
        ) : null}
        {tab === "documents" ? (
          <DocumentsView onOpenOrder={openOrder} onOpenClient={openClient} />
        ) : null}
        {tab === "website" ? (
          <Suspense fallback={<div className="ops-panel">Loading Website CMS…</div>}>
            <CmsStudio />
          </Suspense>
        ) : null}
        {tab === "store" ? <StorePricesView initialSub={storeSub} /> : null}
        {tab === "settings" ? <SettingsView /> : null}
      </main>
    </div>
  );
}

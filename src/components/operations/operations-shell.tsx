import { lazy, Suspense, useEffect, useState } from "react";
import { Inbox, Package, Users, Globe, ShoppingBag, Settings2, ArrowLeft } from "lucide-react";
import { OPERATIONS_NAV, type OperationsTabId } from "./operations-helpers";
import { InboxView } from "./inbox-view";
import { OrdersView } from "./orders-view";
import { ClientsView } from "./clients-view";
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
  clients: Users,
  website: Globe,
  store: ShoppingBag,
  settings: Settings2,
} as const;

export function OperationsShell() {
  const [tab, setTab] = useState<OperationsTabId>("inbox");
  const [storeSub, setStoreSub] = useState<"store" | "prices" | "configurator" | "sa-usa">("store");
  const [activeOrderId, setActiveOrderId] = useState("");
  const [inboxCount, setInboxCount] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab") as OperationsTabId | null;
    if (t && OPERATIONS_NAV.some((n) => n.id === t)) setTab(t);
    const sub = params.get("sub");
    if (sub === "store" || sub === "prices" || sub === "configurator" || sub === "sa-usa") setStoreSub(sub);
    const ord = params.get("order");
    if (ord) setActiveOrderId(ord);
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
              </button>
            );
          })}
        </nav>
        <div className="ops-sidebar-foot">
          <a href="/" className="ops-back-link">
            <ArrowLeft size={14} /> Public website
          </a>
        </div>
      </aside>

      <main id="ops-main" className="ops-main">
        {tab === "inbox" ? <InboxView onCountChange={setInboxCount} onOpenOrder={openOrder} /> : null}
        {tab === "orders" ? <OrdersView initialOrderId={activeOrderId} /> : null}
        {tab === "clients" ? <ClientsView onOpenOrder={openOrder} /> : null}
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

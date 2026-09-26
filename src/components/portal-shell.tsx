import type { ReactNode } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  Truck,
  FileText,
  Settings2,
  Users,
  ShieldCheck,
  Newspaper,
  Crosshair,
  MessagesSquare,
  FolderUp,
  Globe,
  SlidersHorizontal,
  Briefcase,
} from "lucide-react";
import { Link } from "@/components/site-chrome";

export const staffTabs = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "content", label: "Website content", Icon: Newspaper },
  { id: "quotes", label: "Quote requests", Icon: Crosshair },
  { id: "configurator", label: "Configurator", Icon: SlidersHorizontal },
  { id: "crm", label: "CRM", Icon: Briefcase },
  { id: "sa-usa", label: "SA-USA", Icon: Globe },
  { id: "deliveries", label: "Delivery updates", Icon: Truck },
  { id: "documents", label: "Documents", Icon: FileText },
  { id: "clients", label: "Clients & messages", Icon: Users },
  { id: "settings", label: "Settings", Icon: Settings2 },
];

export const clientTabs = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "deliveries", label: "Your journey", Icon: Truck },
  { id: "documents", label: "Documents", Icon: FileText },
  { id: "paperwork", label: "Sensitive docs", Icon: FolderUp },
  { id: "messages", label: "Messages", Icon: MessagesSquare },
];

export function PortalShell({
  children,
  tab,
  onTab,
  staff = false,
  name = "Private client",
  email = "",
}: {
  children: ReactNode;
  tab: string;
  onTab: (value: string) => void;
  staff?: boolean;
  name?: string;
  email?: string;
}) {
  const tabs = staff ? staffTabs : clientTabs;
  return (
    <div className="portal-shell">
      <a className="skip-link" href="#main">
        Skip to workspace
      </a>
      <aside className="portal-sidebar">
        <Link href="/" className="logo-link">
          <img src="/images/custom-nation-logo.png" alt="Custom Nation home" width="180" height="87" />
        </Link>
        <div className="sidebar-label">{staff ? "THE STAFF WORKSPACE" : "THE PRIVATE CLIENT EXPERIENCE"}</div>
        <nav aria-label={staff ? "Staff workspace" : "Client workspace"}>
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => onTab(id)} className={tab === id ? "selected" : ""}>
              <Icon size={19} />
              {label}
              {tab === id && <span />}
            </button>
          ))}
          {staff && <a href="/operations/enquiries"><MessagesSquare size={19} />General enquiries</a>}
        </nav>
        <div className="sidebar-concierge">
          <span className="eyebrow light">YOUR CUSTOM NATION TEAM</span>
          <p>A conversation away.</p>
          <a href="mailto:info@customnation.co.za">
            Get in touch <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="sidebar-profile">
          <span className="avatar">{(name[0] || "C").toUpperCase()}</span>
          <div>
            <strong>{name}</strong>
            <small>{email || (staff ? "Authorised staff" : "Private client")}</small>
          </div>
        </div>
      </aside>
      <div className="portal-body">
        <header className="portal-topbar">
          <Link href="/" className="portal-mobile-logo">
            CN<span> / </span>CUSTOM NATION
          </Link>
          <span className="portal-breadcrumb">
            CUSTOM NATION <span>/</span> {staff ? "WORKSPACE" : "PRIVATE CLIENT"}
          </span>
          <div>
            <span className="secure-label">
              <ShieldCheck size={15} />
              {staff ? "Authorised staff" : "Private workspace"}
            </span>
            <a href="/">
              Back to the website <ArrowUpRight size={14} />
            </a>
          </div>
        </header>
        <nav className="portal-mobile-nav" aria-label="Workspace sections">
          {tabs.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => onTab(id)} className={tab === id ? "selected" : ""}>
              {label}
            </button>
          ))}
          {staff && <a href="/operations/enquiries">General enquiries</a>}
        </nav>
        <main id="main" className="portal-main">
          {children}
        </main>
        <footer className="portal-bottom">
          <span>Custom Nation (Pty) Ltd · {staff ? "Staff workspace" : "Your private client space"}</span>
          <Link href="/privacy">Privacy</Link>
        </footer>
      </div>
    </div>
  );
}

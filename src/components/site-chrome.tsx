import { useState, type CSSProperties, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link as RouterLink, useRouterState } from "@tanstack/react-router";
import { PUBLIC_CLIENT_LOGIN } from "@/lib/coming-soon-gate";
import { useComingSoon } from "@/lib/use-coming-soon";
import { Facebook, Instagram, Menu, X, Youtube } from "lucide-react";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

export const SITE_SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/customnationsa", Icon: Instagram },
  { label: "Facebook", href: "https://www.facebook.com/thecustomnation", Icon: Facebook },
  { label: "YouTube", href: "https://www.youtube.com/@customnationsa", Icon: Youtube },
] as const;

export function SiteSocials() {
  return (
    <nav className="site-socials" aria-label="Social">
      {SITE_SOCIALS.map(({ label, href, Icon }) => (
        <a key={label} href={href} target="_blank" rel="noreferrer">
          <Icon size={17} aria-hidden="true" />
          <span>{label} ↗</span>
        </a>
      ))}
    </nav>
  );
}

type LinkProps = {
  href?: string;
  to?: string;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
  tabIndex?: number;
  onClick?: () => void;
  style?: CSSProperties;
};

export function Link({ href, to, onClick, ...rest }: LinkProps) {
  const dest = to || href || "/";
  const [path, hash] = dest.split("#");
  if (path === "/enquiries" || path === "/operations/enquiries") {
    return <a href={dest} onClick={onClick} {...rest} />;
  }
  const brand = path.match(/^\/brands\/([^/?]+)$/);
  if (brand) {
    const slug = brand[1];
    return (
        <RouterLink
          to="/brands/$slug"
          params={{ slug }}
          onClick={onClick}
          {...rest}
        />
      );
  }
  const item = dest.match(/^\/collection\/([^/?#]+)$/);
  if (item) {
    return (
      <RouterLink
        to="/collection/$slug"
        params={{ slug: item[1] }}
        onClick={onClick}
        {...rest}
      />
    );
  }
  const special = dest.match(/^\/specials\/([^/?#]+)$/);
  if (special) {
    return (
      <RouterLink
        to="/specials/$slug"
        params={{ slug: special[1] }}
        onClick={onClick}
        {...rest}
      />
    );
  }
  return (
    <RouterLink to={(path || "/") as "/"} hash={hash || undefined} onClick={onClick} {...rest} />
  );
}

type NavChild = { label: string; href: string };
type NavItem = { label: string; href?: string; children?: NavChild[] };

export const ourBrands: NavItem = {
  label: "Our Brands",
  children: [
    { label: "American Rifle Company", href: "/brands/american-rifle-company" },
    { label: "Hardy Rifle", href: "/brands/hardy" },
    { label: "Grayboe", href: "/brands/grayboe" },
    { label: "IBI Precision Systems", href: "/brands/international-barrels" },
    { label: "VOERE", href: "/brands/voere" },
    { label: "HST Mechanik", href: "/brands/hst-mechanik" },
    { label: "Falcon Optical Systems", href: "/brands/falcon-optics" },
    { label: "MDT", href: "/brands/mdt" },
    { label: "Kroseg Precision", href: "/brands/kroseg" },
  ],
};

const goCustom: NavItem = {
  label: "Go Custom",
  children: [
    { label: "Actions", href: "/go-custom/actions" },
    { label: "Barrels", href: "/go-custom/barrels" },
    { label: "Barreled Actions", href: "/go-custom/barreled-actions" },
  ],
};

/** Hidden for the launch (Jonathan, 11 Oct 2026). Set to true to bring the Accessories menu back. */
const SHOW_ACCESSORIES = false;

const accessories: NavItem = {
  label: "Accessories",
  children: [
    { label: "Optics", href: "/optics" },
    { label: "Suppressors", href: "/suppressors" },
    { label: "Get Triggered", href: "/get-triggered" },
  ],
};

/** Connect menu (Jonathan, 13 Oct 2026): About Us and Contact Us, nothing else. */
const connect: NavItem = {
  label: "Connect",
  // No parent href: active state comes from /about|/contact children only (avoids looking like "Contact").
  children: [
    { label: "About Us", href: "/about" },
    { label: "Contact Us", href: "/contact" },
  ],
};

const fullNavigation: NavItem[] = [
  ourBrands,
  goCustom,
  ...(SHOW_ACCESSORIES ? [accessories] : []),
  { label: "Specials", href: "/specials" },
  { label: "Build Your Rifle", href: "/customise" },
  { label: "SA-USA", href: "/usa" },
  connect,
];

const launchNavigation: NavItem[] = [
  ourBrands,
  goCustom,
  ...(SHOW_ACCESSORIES ? [accessories] : []),
  { label: "Specials", href: "/specials" },
  { label: "Build Your Rifle", href: "/customise" },
  { label: "SA-USA", href: "/usa" },
  connect,
];

/** Figma footer EXPLORE (464:741): five top-level links only. */
const footerExplore = [
  { label: "Our Brands", href: "/brands" },
  { label: "Specials", href: "/specials" },
  { label: "Build Your Rifle", href: "/customise" },
  { label: "SA-USA", href: "/usa" },
  { label: "Connect", href: "/contact" },
];

function navActive(path: string, href?: string, children?: { href: string }[]) {
  if (
    children?.some(
      (child) => path === child.href || path.startsWith(`${child.href}/`),
    )
  )
    return true;
  if (!href) return false;
  return path === href || path.startsWith(`${href}/`);
}

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const comingSoon = useComingSoon();
  const navigation = comingSoon ? launchNavigation : fullNavigation;
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={`site-header ${overlay ? "header-overlay" : ""}`}>
        <div className="header-inner wrap">
          <Link href="/" className="logo-link" aria-label="Custom Nation home">
            <img
              src="/images/custom-nation-logo.png"
              alt="Custom Nation — Precision Rifle Works"
              width={180}
              height={87}
            />
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map((item) =>
              "children" in item && item.children ? (
                <div
                  key={item.label}
                  className="nav-dropdown"
                  onMouseLeave={() =>
                    setOpenMenu((value) => (value === item.label ? null : value))
                  }
                  onBlur={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    )
                      setOpenMenu((value) => (value === item.label ? null : value));
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setOpenMenu((value) => (value === item.label ? null : value));
                      event.currentTarget.querySelector("button")?.focus();
                    }
                  }}
                >
                  <button
                    type="button"
                    className={
                      navActive(path, item.href, item.children)
                        ? "nav-parent active"
                        : "nav-parent"
                    }
                    aria-haspopup="true"
                    aria-expanded={openMenu === item.label}
                    onClick={() =>
                      setOpenMenu((value) => (value === item.label ? null : item.label))
                    }
                  >
                    {item.label}
                  </button>
                  <div className="nav-sub" hidden={openMenu !== item.label}>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={navActive(path, child.href) ? "active" : ""}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href!}
                  className={navActive(path, item.href) ? "active" : ""}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <div className="header-actions">
            {PUBLIC_CLIENT_LOGIN ? (
              <Link
                href="/account"
                className="portal-link"
                aria-label="Client login"
              >
                <span>Client login</span>
              </Link>
            ) : null}
            <Link href="/contact" className="button header-contact">
              Get in touch →
            </Link>
            <Dialog.Trigger asChild>
              <button
                aria-label="Open navigation"
                className="icon-button mobile-menu"
                type="button"
                onClick={() => setOpen(true)}
              >
                <Menu size={23} />
              </button>
            </Dialog.Trigger>
          </div>
        </div>
      </header>
      {open ? (
        <Dialog.Portal>
          <Dialog.Overlay className="nav-sheet-backdrop" />
          <Dialog.Content
            className="nav-sheet nav-sheet-panel"
            aria-describedby={undefined}
          >
            <div className="nav-sheet-head">
              <Dialog.Title asChild>
                <h2>CUSTOM NATION</h2>
              </Dialog.Title>
              <button
                type="button"
                className="icon-button"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
              >
                <X size={22} />
              </button>
            </div>
            <nav aria-label="Mobile navigation">
              {navigation.map((item) =>
                "children" in item && item.children ? (
                  <div key={item.label} className="nav-sheet-group">
                    <span>{item.label}</span>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href!}
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                ),
              )}
              <Link href="/contact" className="button header-contact" onClick={() => setOpen(false)}>
                Get in touch →
              </Link>
              {PUBLIC_CLIENT_LOGIN ? (
                <Link href="/account" onClick={() => setOpen(false)}>
                  Client login
                </Link>
              ) : null}
            </nav>
            <p>SOUTH AFRICA</p>
          </Dialog.Content>
        </Dialog.Portal>
      ) : null}
    </Dialog.Root>
  );
}

export function SiteFooter() {
  const comingSoon = useComingSoon();
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link href="/" className="logo-link">
            <img src="/images/custom-nation-logo.png" alt="Custom Nation" width={228} height={108} loading="lazy" />
          </Link>
          <p>Rooted in South Africa. Connected to the world.</p>
        </div>
        <div className="footer-nav-cols">
          <div>
            <span className="eyebrow">EXPLORE</span>
            {footerExplore.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
          <div>
            <span className="eyebrow">YOUR SPACE</span>
            {!comingSoon ? <Link href="/account">Client Login</Link> : null}
            {!comingSoon ? <Link href="/news">News</Link> : null}
            <a href="mailto:sales@customnation.co.za">Contact the team</a>
            {!comingSoon && <Link href="/contact#enquiry">Send a general enquiry</Link>}
            {!comingSoon ? <Link href="/operations">Staff login</Link> : null}
          </div>
        </div>
        <div className="footer-connect">
          <span className="eyebrow">STAY CONNECTED</span>
          <FooterContacts />
          <SiteSocials />
          <SisterSites />
        </div>
      </div>
      <div className="wrap footer-bottom">
        <div className="footer-corporate">
          <span>© {new Date().getFullYear()} Custom Nation (Pty) Ltd</span>
          <span>Part of The Tactical Nation, Inc.</span>
        </div>
        <LegalFooterLinks />
      </div>
    </footer>
  );
}

export function PageIntro({
  number,
  title,
  description,
  className,
}: {
  number: string;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={className ? `page-intro wrap ${className}` : "page-intro wrap"}>
      <div className="eyebrow">
        <EyebrowPipe />
        {number}
      </div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

export function ComingSoonHeader() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header header-overlay coming-soon-header">
        <div className="header-inner wrap">
          <Link href="/" className="logo-link" aria-label="Custom Nation home">
            <img
              src="/images/custom-nation-logo.png"
              alt="Custom Nation — Precision Rifle Works"
              width={180}
              height={87}
            />
          </Link>
          <nav className="desktop-nav coming-soon-header-nav" aria-label="Coming soon">
            <Link href="/account" className="portal-link">
              <span>Client login</span>
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

export function ComingSoonFooter() {
  return (
    <footer className="site-footer coming-soon-footer">
      <div className="wrap footer-grid coming-soon-footer-grid">
        <div>
          <Link href="/" className="logo-link">
            <img
              src="/images/custom-nation-logo.png"
              alt="Custom Nation"
              width={180}
              height={87}
            />
          </Link>
          <p>
            Rooted in South Africa.
            <br />
            Connected to the world.
          </p>
        </div>
        <div>
          <span className="eyebrow">STAY CONNECTED</span>
          <FooterContacts />
          <SiteSocials />
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} Custom Nation (Pty) Ltd</span>
        <span>Part of The Tactical Nation, Inc.</span>
        <LegalFooterLinks />
      </div>
    </footer>
  );
}

/** South African WhatsApp line (footer). Reuse this for every "Ask on WhatsApp" button. */
export const WHATSAPP_SA_HREF = "https://wa.me/27839224211";

/** Footer "Stay connected" numbers and email (Jonathan, 10 Oct 2026). */
const FOOTER_PHONES = [
  { label: "+27 68 637 3249", note: "All product or order enquiries", href: "tel:+27686373249" },
  { label: "+27 83 922 4211", note: "Whatsapp Only: South Africa", href: WHATSAPP_SA_HREF },
  { label: "+1 404 621 8126", note: "Whatsapp Only: USA", href: "https://wa.me/14046218126" },
] as const;

function FooterContacts() {
  return (
    <>
      <div className="footer-phones">
        {FOOTER_PHONES.map((p) => (
          <a
            key={p.label}
            className="footer-phone"
            href={p.href}
            {...(p.href.startsWith("https://") ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            <span>{p.label}</span>
            <small>{p.note}</small>
          </a>
        ))}
      </div>
      <a href="mailto:sales@customnation.co.za">sales@customnation.co.za</a>
    </>
  );
}

/** Sister sites (Figma footer, 12 Oct 2026). */
function SisterSites() {
  return (
    <p className="footer-sisters">
      <a href="https://tngo.tv" target="_blank" rel="noreferrer">
        tngo.tv ↗
      </a>
      <span aria-hidden="true">/</span>
      <a href="https://shotbonus.com" target="_blank" rel="noreferrer">
        shotbonus.com ↗
      </a>
    </p>
  );
}

function LegalFooterLinks() {
  return (
    <div className="footer-legal">
      <Link href="/terms">Terms and Conditions</Link>
      <Link href="/terms-of-use">Terms of Use</Link>
      <Link href="/privacy">Privacy</Link>
    </div>
  );
}

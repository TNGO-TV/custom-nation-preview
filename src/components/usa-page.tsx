import "@/styles/usa-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UsaLinkForm } from "@/components/usa-link-form";

/** SA–USA, rebuilt from Figma "SA–USA • Desktop — DESIGN (13 Oct 2026)". Quote only: no prices, no rates, no formula. */
const STEPS = [
  { title: "Tell us what you want", body: "Send us a link to the product on any US store." },
  { title: "We quote it", body: "You get a formal quotation in your client space." },
  { title: "Permits and import", body: "Swartland Armory handles the dealer side and the paperwork." },
  { title: "Collect or delivery", body: "We keep you updated at every step until it is in your hands." },
];

const SETUPS = [
  { name: "Essential", items: [["Pistol", "Staccato P"], ["Red dot", "Holosun 507C X2"], ["Holster", "Kydex OWB, red-dot cut"]] },
  { name: "Duty", items: [["Pistol", "Staccato P"], ["Red dot", "Trijicon RMR Type 2"], ["Holster", "Safariland 7360RDS"]] },
  { name: "Competition", items: [["Pistol", "Staccato P"], ["Red dot", "Leupold DeltaPoint Pro"], ["Holster", "Competition holster"]] },
];

export function UsaBuyPage() {
  useHashScroll();
  return (
    <>
      <SiteHeader overlay />
      <main id="main" className="hb-page usa-page">
        <HouseHero
          country="UNITED STATES → SOUTH AFRICA"
          title="SA – USA"
          tagline="Anything from the US, sourced and quoted for you"
          cta={{ label: "Send us a link", href: "/usa#send-a-link" }}
          image={{ src: "/images/usa/usa-hero-pof.jpg", alt: "POF USA rifle with a scope, resting against a muddy steel track" }}
        />
        <nav className="hb-index" aria-label="SA–USA">
          <p>CUSTOM NATION / SA–USA</p>
          <ul>
            <li>
              <a href="#how-it-works">How it works</a>
            </li>
            <li>
              <a href="#coming-next">Coming next</a>
            </li>
            <li>
              <a href="#send-a-link">Send a link</a>
            </li>
          </ul>
        </nav>

        <section className="usa-band" aria-labelledby="usa-intro-heading">
          <BarHeading id="usa-intro-heading">ANYTHING FROM THE USA</BarHeading>
          <p className="usa-lead-copy">
            Custom Nation sources firearms, optics and parts from our US partners and handles the import for you
            through Swartland Armory, a registered firearms dealer in South Africa. Tell us what you want and we quote
            it by hand.
          </p>
        </section>

        <section className="usa-band is-white" id="how-it-works" aria-labelledby="usa-how-heading">
          <BarHeading id="usa-how-heading">HOW SA–USA WORKS</BarHeading>
          <ol className="usa-steps">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="usa-step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="usa-band is-dark" id="coming-next" aria-labelledby="usa-next-heading">
          <p className="usa-eyebrow">
            <span aria-hidden="true" /> COMING NEXT
          </p>
          <h2 id="usa-next-heading" className="usa-next-title">
            Search it. Build the setup. We source it.
          </h2>
          <p className="usa-next-copy">
            Soon you will search every product from our US suppliers in one box. Pick a pistol and we put together three
            complete setups with the red dot and holster that fit it. Then request a quote.
          </p>
          <div className="usa-search-preview" aria-hidden="true">
            <span>⌕</span>
            <span className="usa-search-text">staccato p</span>
            <span className="usa-search-button">Search</span>
          </div>
          <p className="usa-example-label">EXAMPLE · STACCATO P — 3 COMPLETE SETUPS</p>
          <ul className="usa-setups">
            {SETUPS.map((setup, index) => (
              <li key={setup.name}>
                <p className="usa-setup-name">
                  <span>{String(index + 1).padStart(2, "0")}</span> {setup.name}
                </p>
                <dl>
                  {setup.items.map(([kind, item]) => (
                    <div key={kind}>
                      <dt>{kind}</dt>
                      <dd>{item}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="usa-preview-tag">
            <span>PREVIEW · EXAMPLE SETUPS</span> Powered by RIG
          </p>
        </section>

        <section className="usa-band usa-send" id="send-a-link" aria-labelledby="usa-send-heading">
          <div>
            <BarHeading id="usa-send-heading">DON'T WAIT. SEND A LINK.</BarHeading>
            <p className="usa-lead-copy">
              Found it on a US store? Paste the link and tell us what you need. We will quote it by hand and come back
              to you.
            </p>
          </div>
          <UsaLinkForm />
        </section>
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

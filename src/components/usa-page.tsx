import "@/styles/usa-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UsaLinkForm } from "@/components/usa-link-form";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

/** SA–USA, rebuilt from Figma "SA–USA • Desktop — DESIGN (13 Oct 2026)". Quote only: no prices, no rates, no formula. */
const STEPS = [
  { title: "Search it", body: "" },
  { title: "We quote it", body: "" },
  { title: "You confirm the order", body: "" },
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
          cta={{ label: "Start searching", href: "/usa#coming-next" }}
          image={{ src: "/images/usa/usa-hero-pof.jpg", alt: "POF USA rifle with a scope, resting against a muddy steel track" }}
        />
        <nav className="hb-index" aria-label="SA–USA">
          <p>CUSTOM NATION / SA – USA</p>
          <ul>
            <li>
              <a href="#how-it-works">How it works</a>
            </li>
            <li>
              <a href="#coming-next">Our search engine</a>
            </li>
            <li>
              <a href="#send-a-link">Send a link</a>
            </li>
          </ul>
        </nav>

        <section className="usa-band" aria-labelledby="usa-intro-heading">
          <BarHeading id="usa-intro-heading">WELCOME TO THE FUTURE</BarHeading>
          <div className="usa-copy">
            <p>
              Custom Nation has built the only live pipeline from the USA to South Africa. This is not simply an
              arbitrary business agreement: as part of The Tactical Nation, Inc. in the USA, we rely on no middle men or
              conduits who just inflate the prices right from stage one in the supply chain.
            </p>
            <p>
              Our group-owned FFL gives us the freedom to access up-to-the-minute pricing and stock reports, and when
              paired with the export permits that have already been approved, Custom Nation has closed 4 of the 5 major
              regulatory steps internally.
            </p>
            <p>
              Our stumbling block, like every other distributor, is the SAPS import permits and ensuring these are done
              timeously and without error. This is impossible to guarantee, and all we can do is go to the courts and
              force our rights. As a group we currently have 4 open cases. This is the commitment we have made and will
              continue to make until we achieve our goals.
            </p>
          </div>
        </section>

        <section className="usa-band is-dark" id="coming-next" aria-labelledby="usa-next-heading">
          <p className="usa-eyebrow">
            <EyebrowPipe /> Our search engine
          </p>
          <h2 id="usa-next-heading" className="usa-next-title">
            This is RIG.
          </h2>
          <div className="usa-next-copy">
            <p>
              We joined forces with Tervory AI to develop a product that starts with a simple search engine and is
              developing into a fully stacked 3D configurator that will generate your entire weapon system before your
              eyes.
            </p>
            <p>
              Using our data feeds, it will not just produce your dream rifle but will match your build with the best
              priced optics, suppressors, muzzle brakes and accessories. When the quote hits your inbox, you will not
              just have your dream weapon system, you will have it at the best price available. Worldwide.
            </p>
          </div>
          <div className="usa-search-preview" aria-hidden="true">
            <span>⌕</span>
            <span className="usa-search-text">staccato p</span>
            <span className="usa-search-button">Search</span>
          </div>
          <p className="usa-example-label">EXAMPLE · STACCATO P — 3 COMPLETE SETUPS</p>
          <ul className="usa-setups">
            {SETUPS.map((setup, index) => (
              <li key={setup.name} className={setup.name === "Duty" ? "is-duty" : undefined}>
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

        <section className="usa-band is-white" id="how-it-works" aria-labelledby="usa-how-heading">
          <BarHeading id="usa-how-heading">1 MILLION+ PRODUCTS: COMING SOON</BarHeading>
          <ol className="usa-steps is-three">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="usa-step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
              </li>
            ))}
          </ol>
          <div className="usa-copy">
            <p>
              <strong>We take care of everything in one client portal:</strong> export, to import, to the SAPS
              motivation letter for your new system.
            </p>
            <p>
              Any delay, refusal or SAPS abuse is met by a fierce legal team. We do not back down, we do not cower, and
              we are proving that Custom Nation actively fights for the rights of our business and your freedom.
            </p>
          </div>
        </section>

        <section className="usa-band is-white" id="old-school" aria-labelledby="usa-old-school-heading">
          <BarHeading id="usa-old-school-heading">OLD SCHOOL? WE GOT YOU COVERED.</BarHeading>
          <div className="usa-copy">
            <p>
              If you're not into all the tech, our API feeds are being live tested as you read this. The pricing on this
              site will reflect US market prices with all duties, taxes, transport and exchange rates included, giving
              you a Rand price right here.
            </p>
          </div>
          <p className="usa-statement">
            1 Million+ products. 1 Million+ prices. <strong>One single destination.</strong>
          </p>
        </section>

        <section className="usa-band usa-send" id="send-a-link" aria-labelledby="usa-send-heading">
          <div>
            <BarHeading id="usa-send-heading">DON'T WAIT. SEND A LINK.</BarHeading>
            <p className="usa-lead-copy">
              Found it on a US store? Paste the link and tell us what you need. We will quote it by hand and send the
              quotation to your client space.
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

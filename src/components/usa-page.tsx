import "@/styles/usa-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UsaLinkForm } from "@/components/usa-link-form";
import { UsaSearch } from "@/components/usa-search";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

/**
 * SA–USA. Search first: RIG (Tervory AI) plus our own catalogue, one rand figure at most, no rates, no formula.
 * Layout from Figma "SA–USA • Desktop — DESIGN (13 Oct 2026)", search band moved up under the hero (20 Oct 2026).
 */
const STEPS = [
  {
    title: "Search it",
    body: "Type the brand, model or part. RIG searches the US catalogue and our own stock and shows one rand figure, landed in South Africa.",
  },
  {
    title: "We quote it",
    body: "Pick the product, or the complete setup, and request your quote. Your quotation lands in your client space with the export and import paperwork already in motion.",
  },
  {
    title: "You confirm the order",
    body: "Accept the quote in your client space. We handle the US export, the SAPS import permit and the motivation letter, and track the journey to your dealer.",
  },
];

const FACTS = [
  { figure: "Own FFL", label: "Our group-owned US licence. No middlemen, no conduits inflating the price at stage one." },
  { figure: "4 of 5", label: "Regulatory steps closed internally. Export permits already approved." },
  { figure: "18 months", label: "Spent building the only live pipeline from the USA to South Africa." },
  { figure: "Phoenix, AZ", label: "Every order ships from our US hub to OR Tambo and is tracked in your client space." },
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
          cta={{ label: "Start searching", href: "/usa#search" }}
          image={{ src: "/images/usa/usa-hero-pof.jpg", alt: "POF USA rifle with a scope, resting against a muddy steel track" }}
        />
        <nav className="hb-index" aria-label="SA–USA">
          <p>CUSTOM NATION / SA – USA</p>
          <ul>
            <li>
              <a href="#search">Search</a>
            </li>
            <li>
              <a href="#how-it-works">How it works</a>
            </li>
            <li>
              <a href="#why">Why Custom Nation</a>
            </li>
            <li>
              <a href="#send-a-link">Send a link</a>
            </li>
          </ul>
        </nav>

        <section className="usa-band is-dark" id="search" aria-labelledby="usa-next-heading">
          <div className="usa-rig-head">
            <div>
              <p className="usa-eyebrow">
                <EyebrowPipe /> Our search engine
              </p>
              <h2 id="usa-next-heading" className="usa-next-title">
                This is RIG.
              </h2>
            </div>
            <div className="usa-next-copy">
              <p>
                Built with Tervory AI. It starts as a search engine and is growing into a configurator that builds your
                entire weapon system before your eyes: the rifle or pistol, then the optics, suppressors, muzzle brakes
                and accessories that fit it, at the best price available. Worldwide.
              </p>
            </div>
          </div>
          <UsaSearch />
        </section>

        <section className="usa-band is-white" id="how-it-works" aria-labelledby="usa-how-heading">
          <BarHeading id="usa-how-heading">HOW IT WORKS</BarHeading>
          <ol className="usa-steps is-three">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="usa-step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="usa-copy">
            <p>
              <strong>We take care of everything in one client portal:</strong> export, to import, to the SAPS
              motivation letter for your new system.
            </p>
          </div>
        </section>

        <section className="usa-band" id="why" aria-labelledby="usa-intro-heading">
          <BarHeading id="usa-intro-heading">WELCOME TO THE FUTURE</BarHeading>
          <div className="usa-why">
            <div className="usa-copy">
              <p>
                Custom Nation has built the only live pipeline from the USA to South Africa. This is not simply an
                arbitrary business agreement: as part of The Tactical Nation, Inc. in the USA, we rely on no middle men
                or conduits who just inflate the prices right from stage one in the supply chain.
              </p>
              <p>
                Our group-owned FFL gives us the freedom to access up-to-the-minute pricing and stock reports, and when
                paired with the export permits that have already been approved, Custom Nation has closed 4 of the 5
                major regulatory steps internally.
              </p>
              <p>
                Our stumbling block, like every other distributor, is the SAPS import permits and ensuring these are
                done timeously and without error. This is impossible to guarantee, and all we can do is go to the courts
                and force our rights. As a group we currently have 4 open cases. Any delay, refusal or SAPS abuse is met
                by a fierce legal team. We do not back down, we do not cower, and we are proving that Custom Nation
                actively fights for the rights of our business and your freedom.
              </p>
            </div>
            <ul className="usa-facts">
              {FACTS.map((fact) => (
                <li key={fact.figure}>
                  <strong>{fact.figure}</strong>
                  <span>{fact.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="usa-band is-white" id="old-school" aria-labelledby="usa-old-school-heading">
          <p className="usa-statement">
            1 Million+ products. <strong>A single destination.</strong>
          </p>
          <BarHeading id="usa-old-school-heading">OLD SCHOOL? WE GOT YOU COVERED.</BarHeading>
          <div className="usa-copy">
            <p>
              If you're not into all the tech, our API feeds are being live tested as you read this. The pricing on this
              site will reflect US market prices with all duties, taxes, transport and exchange rates included, giving
              you a Rand price right here. Found it on a US store already? Send us the link below.
            </p>
          </div>
        </section>

        <section className="usa-band usa-send" id="send-a-link" aria-labelledby="usa-send-heading">
          <div>
            <BarHeading id="usa-send-heading">DON'T WAIT. SEND A LINK.</BarHeading>
            <p className="usa-lead-copy">
              Found it on a US store? Paste the link and tell us what you need. Get your quote in your client space.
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

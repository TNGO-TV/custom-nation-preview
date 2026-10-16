import "@/styles/contact-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { Link } from "@/components/site-chrome";

const ABOUT_BRAND_LINE = [
  { label: "HARDY", href: "/brands/hardy" },
  { label: "GRAYBOE", href: "/brands/grayboe" },
  { label: "KROSEG", href: "/brands/kroseg" },
  { label: "MDT", href: "/brands/mdt" },
  { label: "ARC", href: "/brands/american-rifle-company" },
  { label: "IBI", href: "/brands/international-barrels" },
  { label: "VOERE", href: "/brands/voere" },
  { label: "HST", href: "/brands/hst-mechanik" },
  { label: "FALCON", href: "/brands/falcon-optics" },
] as const;

const ENTITIES = [
  { name: "Swartland Armory (Pty) Ltd", line: "A registered firearms dealer in South Africa." },
  { name: "Custom Nation (Pty) Ltd", line: "The official production channel for Swartland Armory (Pty) Ltd." },
  {
    name: "The Tactical Nation, Inc.",
    line: "Owner of Swartland Armory and Custom Nation. A registered company based at 111B South Governors Drive, Dover, Delaware.",
  },
];

/** About page from the Figma design (13 Oct 2026). Story and values sections wait for Jonathan's copy. */
export function AboutPageBody() {
  useHashScroll();
  return (
    <main id="main" className="hb-page about-page">
      <HouseHero
        country="CUSTOM NATION"
        title="About us"
        tagline="Built by shooters, for shooters"
        cta={{ label: "Our story", href: "/about#who-we-are" }}
        image={{ src: "/images/heroes/about-hero-ridge.jpg", alt: "Carbon rifle on a bipod on a misty mountain ridge" }}
      />
      <nav className="hb-index" aria-label="About">
        <p>CUSTOM NATION / ABOUT</p>
        <ul>
          <li>
            <a href="#who-we-are">Who we are</a>
          </li>
          <li>
            <a href="#our-brands">Our brands</a>
          </li>
        </ul>
      </nav>
      <section className="about-band" id="who-we-are" aria-labelledby="who-heading">
        <BarHeading id="who-heading">WHO WE ARE</BarHeading>
        <ul className="about-entities">
          {ENTITIES.map((entity) => (
            <li key={entity.name}>
              <h3>{entity.name}</h3>
              <p>{entity.line}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="about-band is-white about-brands-band" id="our-brands" aria-labelledby="brands-heading">
        <div className="about-brands-copy">
          <p className="about-brands-label" id="brands-heading">OUR PARTNER BRANDS</p>
          <p className="about-brands-line">
            {ABOUT_BRAND_LINE.map((brand, i) => (
              <span key={brand.href}>
                {i > 0 ? <span aria-hidden="true"> · </span> : null}
                <Link href={brand.href}>{brand.label}</Link>
              </span>
            ))}
          </p>
        </div>
        <div className="about-actions">
          <Link className="hb-button is-red" href="/customise">
            Build your rifle →
          </Link>
          <Link className="hb-button" href="/contact">
            Get in touch
          </Link>
        </div>
      </section>
      <HouseNewsletter />
    </main>
  );
}

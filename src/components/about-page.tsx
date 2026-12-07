import "@/styles/contact-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { Link, ourBrands } from "@/components/site-chrome";
import { LegalDocument } from "@/components/legal-document";
import { usePublishedContent } from "@/lib/use-published-content";

const ENTITIES = [
  { name: "Swartland Armory (Pty) Ltd", line: "A registered firearms dealer in South Africa." },
  { name: "Custom Nation (Pty) Ltd", line: "The official production channel for Swartland Armory." },
  {
    name: "The Tactical Nation, Inc.",
    line: "Owner of Swartland Armory and Custom Nation. 111B South Governors Drive, Dover, Delaware.",
  },
];

/** About page from the Figma design (13 Oct 2026). Optional CMS markdown overlays story copy cleanly. */
export function AboutPageBody() {
  useHashScroll();
  const { cmsPages } = usePublishedContent();
  const cmsAbout = cmsPages?.about;
  const title = typeof cmsAbout?.title === "string" && cmsAbout.title.trim() ? cmsAbout.title.trim() : "About us";
  const cmsMarkdown = typeof cmsAbout?.markdown === "string" && cmsAbout.markdown.trim() ? cmsAbout.markdown.trim() : "";
  return (
    <main id="main" className="hb-page about-page">
      <HouseHero
        country="CUSTOM NATION"
        title={title}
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
        {cmsMarkdown ? <LegalDocument markdown={cmsMarkdown} /> : null}
        <ul className="about-entities">
          {ENTITIES.map((entity) => (
            <li key={entity.name}>
              <h3>{entity.name}</h3>
              <p>{entity.line}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="about-band is-white" id="our-brands" aria-labelledby="brands-heading">
        <BarHeading id="brands-heading">OUR PARTNER BRANDS</BarHeading>
        <ul className="about-brands">
          {(ourBrands.children ?? []).map((brand) => (
            <li key={brand.href}>
              <Link href={brand.href}>{brand.label}</Link>
            </li>
          ))}
        </ul>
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

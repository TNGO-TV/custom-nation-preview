import { Mail, Phone, ArrowUpRight } from "lucide-react";
import { ComingSoonFooter, ComingSoonHeader, Link } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";

export function ComingSoonHome() {
  return (
    <>
      <ComingSoonHeader />
      <main id="main">
        <section className="coming-soon house-hero" aria-label="Coming soon">
          <img
            className="coming-soon-image"
            src={HOUSE_HERO}
            alt="Hardy rifle in the field"
            fetchPriority="high"
            width={1600}
            height={1067}
          />
          <div className="coming-soon-shade" />
          <div className="coming-soon-content wrap">
            <div className="eyebrow light">
              <span className="red-line" />
              Exclusive in South Africa
            </div>
            <p className="coming-soon-kicker">The new Custom Nation site</p>
            <h1>
              Custom precision.
              <br />
              New home, shortly.
            </h1>
            <p className="coming-soon-lead">
              Hardy, Grayboe, IBI, American Rifle Company, VOERE, HST Mechanik and Falcon.
              Quoted from Pretoria. Reach the team while the public pages finish.
            </p>
            <div className="coming-soon-actions">
              <Link className="button red" href="/customise">
                Build a rifle <ArrowUpRight size={18} />
              </Link>
              <Link className="button white" href="/usa">
                SA → USA <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="coming-soon-contact">
              <a href="mailto:info@customnation.co.za">
                <Mail size={16} aria-hidden="true" />
                info@customnation.co.za
              </a>
              <a href="tel:+27686373249">
                <Phone size={16} aria-hidden="true" />
                +27 68 637 3249
              </a>
              <a
                href="https://www.instagram.com/customnationsa/"
                target="_blank"
                rel="noreferrer"
                className="coming-soon-portal"
              >
                Instagram <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="coming-soon-bottom wrap">
            <span>Precision rifle works</span>
            <span>Pretoria, South Africa</span>
          </div>
        </section>
      </main>
      <ComingSoonFooter />
    </>
  );
}

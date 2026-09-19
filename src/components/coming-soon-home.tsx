import { Mail, Phone, ArrowUpRight } from "lucide-react";
import { ComingSoonFooter, ComingSoonHeader, Link } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { comingSoonCopy } from "@/lib/house-launch";

export function ComingSoonHome() {
  return (
    <>
      <ComingSoonHeader />
      <main id="main">
        <section className="coming-soon house-hero" aria-label="Coming soon">
          <img
            className="coming-soon-image"
            src={HOUSE_HERO}
            alt="Rifle in country"
            fetchPriority="high"
            width={1600}
            height={1067}
          />
          <div className="coming-soon-shade" />
          <div className="coming-soon-content wrap">
            <div className="eyebrow">
              <span className="red-line" />
              {comingSoonCopy.eyebrow}
            </div>
            <p className="coming-soon-kicker">{comingSoonCopy.kicker}</p>
            <h1>
              {comingSoonCopy.titleLine1}
              <br />
              {comingSoonCopy.titleLine2}
            </h1>
            <p className="coming-soon-lead">{comingSoonCopy.lead}</p>
            <div className="coming-soon-actions">
              <Link className="button red" href="/brands">
                {comingSoonCopy.primaryCta} <ArrowUpRight size={18} />
              </Link>
              <Link className="button white" href="/customise">
                {comingSoonCopy.secondaryCta} <ArrowUpRight size={18} />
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
            <span>{comingSoonCopy.bottomLeft}</span>
            <span>{comingSoonCopy.bottomRight}</span>
          </div>
        </section>
      </main>
      <ComingSoonFooter />
    </>
  );
}

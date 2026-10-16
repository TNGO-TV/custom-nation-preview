import { Mail, Phone, ArrowUpRight } from "lucide-react";
import { ComingSoonFooter, ComingSoonHeader } from "@/components/site-chrome";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

export const COMING_SOON_TITLE = "Coming soon | Custom Nation";
export const COMING_SOON_DESCRIPTION =
  "We are moving customnation.co.za onto a new home. The full brand site will be back shortly. In the meantime you can still reach the team by email or phone.";

export function ComingSoonHome() {
  return (
    <>
      <ComingSoonHeader />
      <main id="main">
        <section className="coming-soon" aria-label="Coming soon">
          <img
            className="coming-soon-image"
            src="/images/veld-dawn.webp"
            alt="Dawn light across a South African inspired mountain landscape"
            fetchPriority="high"
            width={1672}
            height={941}
          />
          <div className="coming-soon-shade" />
          <div className="coming-soon-content wrap">
            <div className="eyebrow light">
              <EyebrowPipe />
              CUSTOM NATION · SOUTH AFRICA
            </div>
            <p className="coming-soon-kicker">New website on the way</p>
            <h1>
              COMING
              <br />
              SOON<span className="red-dot">■</span>
            </h1>
            <p className="coming-soon-lead">{COMING_SOON_DESCRIPTION}</p>
            <div className="coming-soon-contact">
              <a href="mailto:sales@customnation.co.za">
                <Mail size={16} aria-hidden="true" />
                sales@customnation.co.za
              </a>
              <a href="tel:+27686373249">
                <Phone size={16} aria-hidden="true" />
                +27 68 637 3249
              </a>
              <a href="https://www.instagram.com/customnationsa/" target="_blank" rel="noreferrer" className="coming-soon-portal">
                Instagram <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="coming-soon-bottom wrap">
            <span>PRECISION RIFLE WORKS</span>
            <span>PRETORIA, SOUTH AFRICA</span>
          </div>
        </section>
      </main>
      <ComingSoonFooter />
    </>
  );
}

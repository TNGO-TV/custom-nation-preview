import "@/styles/usa-launch.css";
import { usaCopy } from "@/lib/usa";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { LandedCostCalculator } from "@/components/landed-cost-calculator";
import { UsaLivePrices } from "@/components/usa-live-prices";

export function UsaBuyPage() {
  const copy = usaCopy();
  return (
    <>
      <SiteHeader />
      <main id="main" className="usa-launch">
        <section className="usa-hero">
          <img
            className="usa-hero-photo"
            src="/images/usa/usa-hero-pof.jpg"
            alt="POF USA rifle with a scope, resting against a muddy steel track"
            width={2000}
            height={947}
            fetchPriority="high"
          />
          <div className="usa-hero-shade" aria-hidden="true" />
          <div className="wrap usa-hero-copy">
            <p className="usa-kicker">{copy.heroEyebrow}</p>
            <h1>{copy.heroTitle}</h1>
            <p className="usa-lead">{copy.heroBody}</p>
            <div className="usa-hero-actions">
              <a className="button red" href="#usa-live-prices">
                View prices
              </a>
              <Link className="button outline usa-hero-secondary" href="/customise">
                Build a rifle
              </Link>
            </div>
          </div>
        </section>

        <div className="wrap usa-body">
          <UsaLivePrices />

          <section id="sa-usa-path" className="usa-how" aria-label="How USA prices and import work">
            <div className="usa-section-head">
              <div>
                <p className="usa-kicker">{copy.pathEyebrow}</p>
                <h2>
                  {copy.pathTitle} {copy.pathSubtitle ? <em>{copy.pathSubtitle}</em> : null}
                </h2>
              </div>
              <p className="usa-lead">{copy.pathIntro}</p>
            </div>
            <ol className="usa-how-grid">
              {copy.steps.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="usa-estimate" aria-label="Sample estimate">
            <LandedCostCalculator />
          </section>

          <section className="usa-close">
            <p className="usa-kicker">{copy.contactEyebrow}</p>
            <h2>{copy.contactTitle}</h2>
            <p className="usa-lead">{copy.contactIntro}</p>
            <a className="button red" href="#usa-live-prices">
              View prices
            </a>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

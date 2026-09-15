import { ArrowUpRight } from "lucide-react";
import "@/styles/usa-launch.css";
import { usaCopy } from "@/lib/usa";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { LandedCostCalculator } from "@/components/landed-cost-calculator";

export function UsaBuyPage() {
  const copy = usaCopy();
  return (
    <>
      <SiteHeader />
      <main id="main" className="usa-launch">
        <section className="usa-launch-hero">
          <div className="wrap usa-launch-hero-inner">
            <p className="usa-kicker">{copy.heroEyebrow}</p>
            <h1>
              {copy.heroTitle}
              <span>South Africa to the United States.</span>
            </h1>
            <p className="usa-lead">{copy.heroBody}</p>
            <div className="usa-hero-actions">
              <Link className="button red" href="/customise">
                Build Your Rifle <ArrowUpRight size={18} />
              </Link>
              <Link className="button ghost" href="/calculator">
                Landed cost <ArrowUpRight size={18} />
              </Link>
              <span className="usa-soon-pill">Live catalogue · Opening Soon</span>
            </div>
            <dl className="usa-stats">
              <div>
                <dt>Expected saving</dt>
                <dd>25–40%</dd>
              </div>
              <div>
                <dt>Usual local wait</dt>
                <dd>18 months</dd>
              </div>
              <div>
                <dt>Catalogue feed</dt>
                <dd>Opening Soon</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="wrap usa-launch-block">
          <LandedCostCalculator />
        </section>

        <section className="wrap usa-launch-block">
          <p className="usa-kicker">{copy.pathEyebrow}</p>
          <h2>
            {copy.pathTitle} <em>{copy.pathSubtitle}</em>
          </h2>
          <p className="usa-lead">{copy.pathIntro}</p>
          <ol className="usa-launch-grid">
            {copy.steps.map((step, index) => (
              <li key={step.title}>
                <small>{String(index + 1).padStart(2, "0")} · {step.status}</small>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="usa-feed-band">
          <div className="wrap">
            <p className="usa-kicker">{copy.quoteEyebrow}</p>
            <h2>
              {copy.quoteTitle} <em>{copy.quoteSubtitle}</em>
            </h2>
            <p className="usa-lead">{copy.quoteIntro}</p>
            <div className="usa-feed-frame" aria-hidden="true">
              <div className="usa-feed-scan" />
              <p>US distributor feed</p>
              <strong>Opening Soon</strong>
            </div>
            <div className="usa-launch-grid">
              {copy.quotes.map((card) => (
                <article key={card.title}>
                  <small>{card.label} · {card.hold}</small>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="wrap usa-launch-close">
          <p className="usa-kicker">{copy.contactEyebrow}</p>
          <h2>
            {copy.contactTitle} <em>{copy.contactSubtitle}</em>
          </h2>
          <p className="usa-lead">{copy.contactIntro}</p>
          <Link className="button red" href="/customise">
            Build Your Rifle <ArrowUpRight size={18} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

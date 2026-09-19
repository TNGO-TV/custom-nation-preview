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
            </h1>
            <p className="usa-lead">{copy.heroBody}</p>
            <div className="usa-hero-actions">
              <Link className="button red" href="/customise">
                Build this rifle <ArrowUpRight size={18} />
              </Link>
              <a className="button ghost" href="#not-on-site">
                Found something not on the site <ArrowUpRight size={18} />
              </a>
            </div>
            <dl className="usa-stats">
              <div>
                <dt>Scope</dt>
                <dd>Off-catalogue + USA feeds</dd>
              </div>
              <div>
                <dt>Path</dt>
                <dd>Talk to Pretoria</dd>
              </div>
              <div>
                <dt>The line</dt>
                <dd>SA → USA / EU</dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="not-on-site" className="wrap usa-launch-block">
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

        <section className="wrap usa-launch-block" aria-label="Indicative landed estimate">
          <LandedCostCalculator />
        </section>

        <section className="usa-feed-band">
          <div className="wrap">
            <p className="usa-kicker">{copy.quoteEyebrow}</p>
            <h2>
              {copy.quoteTitle} <em>{copy.quoteSubtitle}</em>
            </h2>
            <p className="usa-lead">{copy.quoteIntro}</p>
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
            Build this rifle <ArrowUpRight size={18} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

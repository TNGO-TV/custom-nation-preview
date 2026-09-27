import { ArrowUpRight } from "lucide-react";
import "@/styles/usa-launch.css";
import { useComingSoon } from "@/lib/use-coming-soon";
import { usaCopy } from "@/lib/usa";
import { usaBuyFlow, usaBuyFlowIntro, usaBuyPreviewNote } from "@/lib/usa-buy-shell";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { LandedCostCalculator } from "@/components/landed-cost-calculator";
import { UsaLivePrices } from "@/components/usa-live-prices";

/** Real house JPEG already on disk — American Rifle Company on the SA–USA line. Do not invent assets. */
const USA_HOUSE_PHOTO =
  "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg";

export function UsaBuyPage() {
  const comingSoon = useComingSoon();
  const copy = usaCopy();
  return (
    <>
      <SiteHeader />
      <main id="main" className="usa-launch">
        <section className="usa-launch-hero">
          <div className="wrap usa-launch-hero-grid">
            <div className="usa-launch-hero-copy">
              <p className="usa-kicker">{copy.heroEyebrow}</p>
              <h1>{copy.heroTitle}</h1>
              <p className="usa-lead">{copy.heroBody}</p>
              <div className="usa-hero-actions">
                <a className="button red" href="#usa-live-prices">
                  Live prices <ArrowUpRight size={18} />
                </a>
                <Link className="button outline" href="/customise">
                  Build this rifle <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <figure className="usa-launch-hero-photo">
              <img
                src={USA_HOUSE_PHOTO}
                alt="American Rifle Company rifle on the Custom Nation SA–USA line"
                width={1920}
                height={1920}
                fetchPriority="high"
              />
            </figure>
          </div>
          <dl className="usa-stats wrap">
            <div>
              <dt>Buy</dt>
              <dd>Live ZAR</dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd>USA</dd>
            </div>
            <div>
              <dt>Import</dt>
              <dd>Facilitated</dd>
            </div>
          </dl>
        </section>

        {comingSoon ? (
          <section className="wrap usa-preview-note" aria-label="Preview notice">
            <p className="usa-kicker">{usaBuyPreviewNote.kicker}</p>
            <h2>{usaBuyPreviewNote.title}</h2>
            <p className="usa-lead">{usaBuyPreviewNote.body}</p>
          </section>
        ) : null}

        <UsaLivePrices />

        <section id="sa-usa-path" className="wrap usa-launch-block">
          <p className="usa-kicker">{usaBuyFlowIntro.eyebrow}</p>
          <h2>
            {usaBuyFlowIntro.title} <em>{usaBuyFlowIntro.subtitle}</em>
          </h2>
          <p className="usa-lead">{usaBuyFlowIntro.body}</p>
          <ol className="usa-buy-rail" aria-label="SA to USA stages">
            {usaBuyFlow.map((stage, index) => (
              <li key={stage.id}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {stage.title}
              </li>
            ))}
          </ol>
          <ol className="usa-buy-flow">
            {usaBuyFlow.map((stage, index) => (
              <li
                key={stage.id}
                id={`usa-stage-${stage.id}`}
                className={stage.placeholder ? "usa-buy-stage-placeholder" : undefined}
              >
                <small>
                  {String(index + 1).padStart(2, "0")} · {stage.hold}
                </small>
                <h3>{stage.title}</h3>
                <p>{stage.body}</p>
              </li>
            ))}
          </ol>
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
          <div className="usa-hero-actions">
            <a className="button red" href="#usa-live-prices">
              Live prices <ArrowUpRight size={18} />
            </a>
            <Link className="button outline" href="/customise">
              Build this rifle <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

import { ArrowUpRight } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { usePublishedContent } from "@/lib/use-published-content";

export function UsaBuyPage() {
  const { usa: copy } = usePublishedContent();
  if (!copy) return <><SiteHeader /><main id="main" className="wrap"><h1>Page unavailable</h1></main><SiteFooter /></>;
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page usa-page">
        <PageIntro
          number={copy.heroEyebrow}
          title={copy.heroTitle}
          description={copy.heroBody}
        />
        <section
          className="wrap section usa-flow-section"
          aria-label="SA–USA background"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">{copy.pathEyebrow}</div>
              <h2>
                {copy.pathTitle}
                <br />
                <span className="muted-heading">{copy.pathSubtitle}</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>{copy.pathIntro}</p>
            </div>
          </div>
          {copy.steps.length > 0 && (
            <ol className="usa-flow">
              {copy.steps.map((step, index) => (
                <li className="usa-flow-step" key={`${index}-${step.title}`}>
                  <div className="usa-flow-index">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div className="usa-flow-copy">
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                      {step.status && <span>{step.status}</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="wrap section" aria-label="Service status">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{copy.quoteEyebrow}</div>
              <h2>
                {copy.quoteTitle}
                <br />
                <span className="muted-heading">{copy.quoteSubtitle}</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>{copy.quoteIntro}</p>
            </div>
          </div>
          {copy.quotes.length > 0 && (
            <div className="usa-quote-grid">
              {copy.quotes.map((card, index) => (
                <article
                  className="usa-quote-card"
                  key={`${index}-${card.title}`}
                >
                  <small>{card.label}</small>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                  {card.hold && <strong>{card.hold}</strong>}
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="wrap section" aria-label="Contact the team">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{copy.contactEyebrow}</div>
              <h2>
                {copy.contactTitle}
                <br />
                <span className="muted-heading">{copy.contactSubtitle}</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>{copy.contactIntro}</p>
              <Link className="button red" href="/contact">
                Contact Custom Nation <ArrowUpRight size={19} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

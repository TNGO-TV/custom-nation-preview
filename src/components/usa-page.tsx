import { ArrowUpRight, CreditCard, Landmark, MessageSquare, Ship, Warehouse } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { usePublishedContent } from "@/lib/use-published-content";

const ICONS = [MessageSquare, Warehouse, Ship, Landmark, CreditCard];

function displayTitle(title: string, subtitle: string, fallback: string) {
  const main = title.trim() || fallback;
  const sub = subtitle.trim();
  return (
    <>
      {main}
      {sub ? (
        <>
          <br />
          <span className="muted-heading">{sub}</span>
        </>
      ) : null}
    </>
  );
}

export function UsaBuyPage() {
  const { usa: copy } = usePublishedContent();
  if (!copy) return <><SiteHeader /><main className="wrap"><h1>Page unavailable</h1></main><SiteFooter /></>;
  const steps = copy.steps.length ? copy.steps : [{ title: "", body: "", status: "" }];
  const quotes = copy.quotes.length ? copy.quotes : [];
  const slots = Math.max(0, copy.slotCount);

  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page usa-page">
        <PageIntro
          number={copy.heroEyebrow.trim() || "SA → USA"}
          title={copy.heroTitle.trim() || "PAGE TITLE."}
          description={copy.heroBody.trim() || "Add the SA–USA introduction in Website content."}
        />

        <section className="wrap section usa-flow-section" aria-label="How the SA to USA path works">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.pathEyebrow.trim() || "THE PATH"}
              </div>
              <h2>{displayTitle(copy.pathTitle, copy.pathSubtitle, "SECTION TITLE.")}</h2>
            </div>
            <div className="section-intro">
              <p>{copy.pathIntro.trim() || "Add the path introduction in Website content."}</p>
            </div>
          </div>

          <ol className="usa-flow">
            {steps.map((step, index) => {
              const Icon = ICONS[index % ICONS.length];
              return (
                <li key={`${step.title}-${index}`} className="usa-flow-step">
                  <div className="usa-flow-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div className="usa-flow-copy">
                    <Icon aria-hidden="true" />
                    <div>
                      <h3>{step.title.trim() || `Step ${index + 1}`}</h3>
                      <p>{step.body.trim() || "Add this step in Website content."}</p>
                      {step.status.trim() ? <span className="usa-placeholder">{step.status}</span> : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="wrap section usa-quote-section" aria-label="Landed cost">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.quoteEyebrow.trim() || "LANDED COST"}
              </div>
              <h2>{displayTitle(copy.quoteTitle, copy.quoteSubtitle, "SECTION TITLE.")}</h2>
            </div>
            <div className="section-intro">
              <p>{copy.quoteIntro.trim() || "Add landed-cost copy in Website content. Leave the cards empty if this block is not needed yet."}</p>
            </div>
          </div>
          {quotes.length ? (
            <div className="usa-quote-grid">
              {quotes.map((card, index) => (
                <article key={`${card.title}-${index}`} className="usa-quote-card">
                  {card.label.trim() ? <small>{card.label}</small> : null}
                  <h3>{card.title.trim() || `Card ${index + 1}`}</h3>
                  <p>{card.body.trim() || "Add this card in Website content."}</p>
                  {card.hold.trim() ? <strong>{card.hold}</strong> : null}
                </article>
              ))}
            </div>
          ) : (
            <div className="brand-slot brand-slot-collection">Landed-cost cards are added in Website content</div>
          )}
        </section>

        <section className="wrap section" aria-label="USA product slots">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.slotsEyebrow.trim() || "PRODUCT SLOTS"}
              </div>
              <h2>{displayTitle(copy.slotsTitle, copy.slotsSubtitle, "SECTION TITLE.")}</h2>
            </div>
            <div className="section-intro">
              <p>{copy.slotsIntro.trim() || "Set how many empty product slots to show, or leave at 0."}</p>
            </div>
          </div>
          {slots ? (
            <div className="collection-grid" style={{ marginTop: 28 }}>
              {Array.from({ length: slots }, (_, index) => (
                <div key={index} className="product-card special-card" aria-label={`USA product slot ${index + 1}`}>
                  <div className="product-visual">
                    <span className="product-index">{String(index + 1).padStart(2, "0")} / USA</span>
                    <div className="brand-slot">Product {index + 1}</div>
                  </div>
                  <div className="product-description">
                    <div>
                      <span className="eyebrow">Slot</span>
                      <h3>USA product slot {index + 1}</h3>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="brand-slot brand-slot-collection">No product slots until you set a count in Website content</div>
          )}
        </section>

        <section className="wrap section" aria-label="Next step">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.contactEyebrow.trim() || "TALK TO THE TEAM"}
              </div>
              <h2>{displayTitle(copy.contactTitle, copy.contactSubtitle, "SECTION TITLE.")}</h2>
            </div>
            <div className="section-intro">
              <p>{copy.contactIntro.trim() || "Add the closing line in Website content."}</p>
              <div className="usa-contact-actions">
                <Link className="button red" href="/contact">
                  Contact Custom Nation <ArrowUpRight size={19} />
                </Link>
                <a className="text-link" href="mailto:info@customnation.co.za">
                  info@customnation.co.za <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

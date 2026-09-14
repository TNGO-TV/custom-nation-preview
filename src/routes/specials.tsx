import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { specialPriceLabel, specials } from "@/lib/catalogue";

export const Route = createFileRoute("/specials")({
  head: () => ({
    meta: [
      { title: "Specials | Custom Nation" },
      {
        name: "description",
        content: "Current Custom Nation packages. Published only when the desk has set them.",
      },
    ],
  }),
  component: SpecialsPage,
});

function SpecialsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page specials-page">
        <PageIntro
          number="CURRENT SPECIALS"
          title="LIMITED PACKAGES."
          description={
            specials.length
              ? "Published packages from the catalogue. Prices appear only when the desk has set them."
              : "Nothing is listed on this page until the desk publishes a package. We do not invent prices here."
          }
        />
        {specials.length ? (
          <section className="wrap catalogue-page">
            <div className="collection-grid specials-grid">
              {specials.map((special, index) => (
                <Link key={special.slug} className="product-card special-card" href={`/specials/${special.slug}`}>
                  <div className="product-visual">
                    <span className="product-index">{String(index + 1).padStart(2, "0")} / SPECIAL</span>
                    <ArrowUpRight className="product-arrow" size={20} />
                    {special.image ? (
                      <img src={special.image} alt={special.name} loading="lazy" />
                    ) : (
                      <strong className="brand-wordmark">CN</strong>
                    )}
                  </div>
                  <div className="product-description">
                    <div>
                      <span className="eyebrow">Current special</span>
                      <h3>{special.name}</h3>
                      <span className="product-brand-name">{special.summary || special.description}</span>
                      <span className="special-price">{specialPriceLabel(special.priceCents)}</span>
                    </div>
                    <span className="round-arrow">
                      <ArrowRight size={18} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <section className="wrap specials-empty">
            <p>
              Ask the team for what is on the floor now — Grayboe builds, Hardy rifles, IBI barrels, and the rest of the
              exclusive line. A quote is written for your rifle, not copied from a banner.
            </p>
            <div className="actions">
              <Link className="button red" href="/contact">
                Speak to the desk <ArrowUpRight size={19} />
              </Link>
              <Link className="text-link" href="/customise">
                Build your rifle <ArrowUpRight size={18} />
              </Link>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { specialPriceLabel, specials } from "@/lib/catalogue";

export const Route = createFileRoute("/specials_/$slug")({
  loader: ({ params }) => ({
    special: specials.find((entry) => entry.slug === params.slug),
  }),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.special ? `${loaderData.special.name} | Custom Nation` : "Special | Custom Nation" },
      {
        name: "description",
        content: loaderData?.special?.summary || loaderData?.special?.description || "Current Custom Nation package.",
      },
    ],
  }),
  component: SpecialPage,
});

function SpecialPage() {
  const { special } = Route.useLoaderData();

  if (!special) {
    return (
      <>
        <SiteHeader />
        <main id="main" className="directory-page specials-page">
          <div className="wrap">
            <div className="breadcrumb">
              <Link href="/specials">Current Specials</Link>
              <span>/</span>
              Not listed
            </div>
          </div>
          <section className="wrap specials-empty">
            <p>
              This package is not on the public list. The slug is unknown, or the desk has not published it as an active
              special.
            </p>
            <div className="actions">
              <Link className="button red" href="/specials">
                Current specials <ArrowUpRight size={19} />
              </Link>
              <Link className="text-link" href="/contact">
                Speak to the desk <ArrowUpRight size={18} />
              </Link>
            </div>
          </section>
        </main>
        <SiteFooter />
      </>
    );
  }

  const highlights = special.highlights ?? [];

  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap product-detail special-detail">
        <div className="breadcrumb">
          <Link href="/specials">Current Specials</Link>
          <span>/</span>
          {special.name}
        </div>
        <div className="product-detail-visual">
          {special.image ? (
            <img src={special.image} alt={special.name} />
          ) : (
            <strong className="brand-wordmark">CN</strong>
          )}
          <span className="image-caption">CURRENT SPECIAL{special.sku ? ` / ${special.sku}` : ""}</span>
        </div>
        <div className="detail-copy">
          <div>
            <div className="eyebrow">
              <span className="red-line" />
              CURRENT SPECIAL
            </div>
            <h1>{special.name.toUpperCase()}</h1>
            <p className="special-detail-price">{specialPriceLabel(special.priceCents)}</p>
          </div>
          <div>
            {special.summary ? <p className="special-summary">{special.summary}</p> : null}
            {special.description ? <p>{special.description}</p> : null}
            {highlights.length > 0 ? (
              <>
                <div className="eyebrow" style={{ marginTop: 28 }}>
                  Highlights
                </div>
                <ul className="special-highlights detail-highlights">
                  {highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {special.terms ? (
              <>
                <div className="eyebrow" style={{ marginTop: 28 }}>
                  Terms
                </div>
                <p className="special-terms">{special.terms}</p>
              </>
            ) : null}
            <Link className="text-link" href="/specials">
              All current specials <ArrowUpRight size={18} />
            </Link>
            <br />
            <Link className="text-link" href="/contact">
              Speak to the desk <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

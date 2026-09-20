import { useEffect } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandHouseClose } from "@/components/brand-editorial";
import { usePublishedContent } from "@/lib/use-published-content";
import { associatedImage, associatedLine, associatedSite } from "@/lib/associated-sales";
import { HOUSE_BUILDER, photoHouseFit } from "@/lib/brand-house";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/brands_/associated")({
  head: () =>
    pageHead(
      "Associated brands | Custom Nation",
      "We can get them. They are available. Fit them on the same Custom Nation build.",
      "/brands/associated",
      { index: !COMING_SOON_ONLY },
    ),
  component: AssociatedBrandsPage,
});

function AssociatedBrandsPage() {
  const hash = useRouterState({ select: (s) => s.location.hash });
  const { associatedBrands } = usePublishedContent();
  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <>
      <SiteHeader overlay />
      <main id="main" className="brand-house associated-house">
        <section className="hero house-hero brand-index-hero" aria-label="Associated brands">
          <img
            className="hero-image"
            src={HOUSE_BUILDER}
            alt="Rifle stock in country"
            fetchPriority="high"
            width="1600"
            height="1067"
          />
          <div className="hero-shade" />
          <div className="hero-content wrap">
            <p className="eyebrow">
              <span className="red-line" />
              Associated
            </p>
            <h1>We can get them.</h1>
            <p>They are available. Actions, barrels, chassis and triggers that sit on the same Custom Nation rifle.</p>
          </div>
        </section>

        <section className="associated-house-roll wrap" aria-label="Associated brands">
          <div className="makers-grid house-makers associated-makers">
            {associatedBrands.map((brand) => {
              const photo = associatedImage(brand.slug);
              const brief = associatedLine(brand.slug, brand.description).split(/(?<=\.)\s/)[0];
              const site = associatedSite(brand.slug, brand.sources);
              const visual = photo || brand.logo;
              const fit = visual ? photoHouseFit(visual) : "contain";
              return (
                <article className="maker-card house-maker" id={brand.slug} key={brand.slug}>
                  <div className={`house-maker-frame fit-${fit}`}>
                    {visual ? (
                      site ? (
                        <a href={site} target="_blank" rel="noreferrer" tabIndex={-1}>
                          <img
                            src={visual}
                            alt=""
                            width={photo ? 640 : brand.logoWidth || 200}
                            height={photo ? 400 : brand.logoHeight || 80}
                            loading="lazy"
                            decoding="async"
                          />
                        </a>
                      ) : (
                        <img src={visual} alt="" loading="lazy" decoding="async" />
                      )
                    ) : (
                      <strong className="brand-wordmark">{brand.shortName}</strong>
                    )}
                    <div className="house-maker-shade" />
                    <div className="house-maker-copy">
                      <small>{brand.origin} · available</small>
                      <h2>{brand.name}</h2>
                      <p>{brief}</p>
                      {site ? (
                        <a className="button red" href={site} target="_blank" rel="noreferrer">
                          {brand.shortName} site <ArrowUpRight size={18} />
                        </a>
                      ) : (
                        <Link className="button red" href="/customise">
                          Fit it in a build <ArrowUpRight size={18} />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <BrandHouseClose label="Fit them in a build." />
      </main>
      <SiteFooter />
    </>
  );
}

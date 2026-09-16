import { useEffect } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { usePublishedContent } from "@/lib/use-published-content";
import { associatedImage, associatedLine, associatedSite } from "@/lib/associated-sales";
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
      <SiteHeader />
      <main id="main">
        <section className="associated-intro wrap">
          <div className="eyebrow">
            <span className="red-line" />
            Associated
          </div>
          <h1>We can get them.</h1>
          <p>They are available. Actions, barrels, chassis and triggers that sit on the same Custom Nation rifle.</p>
        </section>

        <section className="brand-strips associated-strips" aria-label="Associated brands">
          <div className="wrap brand-strips-inner">
            {associatedBrands.map((brand) => {
              const photo = associatedImage(brand.slug);
              const brief = associatedLine(brand.slug, brand.description).split(/(?<=\.)\s/)[0];
              const site = associatedSite(brand.slug, brand.sources);
              const visual = photo || brand.logo;
              return (
                <article className="brand-strip" id={brand.slug} key={brand.slug}>
                  {visual ? (
                    site ? (
                      <a className={`brand-strip-photo ${photo ? "fit-contain" : ""}`} href={site} target="_blank" rel="noreferrer">
                        <img
                          className={photo ? "" : "brand-strip-photo-logo"}
                          src={visual}
                          alt=""
                          width={photo ? 640 : brand.logoWidth || 200}
                          height={photo ? 400 : brand.logoHeight || 80}
                          loading="lazy"
                          decoding="async"
                        />
                      </a>
                    ) : (
                      <div className="brand-strip-photo">
                        <img className={photo ? "" : "brand-strip-photo-logo"} src={visual} alt="" loading="lazy" />
                      </div>
                    )
                  ) : (
                    <div className="brand-strip-photo" />
                  )}
                  <div className="brand-strip-id">
                    <small>
                      {brand.origin} · available
                    </small>
                    <p>{brief}</p>
                    {brand.logo ? (
                      <img
                        className="brand-strip-logo"
                        src={brand.logo}
                        alt={brand.name}
                        width={brand.logoWidth || 200}
                        height={brand.logoHeight || 80}
                      />
                    ) : (
                      <strong className="brand-wordmark">{brand.shortName}</strong>
                    )}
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
                </article>
              );
            })}
          </div>
        </section>

        <section className="wrap associated-close">
          <Link className="button dark" href="/customise">
            Fit them in a build <ArrowUpRight size={18} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

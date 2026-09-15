import { usePublishedContent } from "@/lib/use-published-content";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandMedia } from "@/components/brand-editorial";
import { ProductCard } from "@/components/product-card";

export const Route = createFileRoute("/brands_/$slug")({
  loader: ({ params, context }) => {
    const brands = context.publishedContent?.brands ?? [];
    const brand = brands.find((item) => item.slug === params.slug);
    if (!brand) throw notFound();
    if (brand.relationship === "associated") {
      throw redirect({ to: "/brands/associated", hash: brand.slug });
    }
    return { brand };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.brand.name ?? "Brand"} | Custom Nation` },
      { name: "description", content: loaderData?.brand.description ?? "" },
    ],
  }),
  component: BrandPage,
});

function BrandPage() {
  const { brand } = Route.useLoaderData();
  const { collection } = usePublishedContent();
  const items = collection.filter((item) => item.brandSlug === brand.slug);
  const gallery = brand.gallery ?? [];
  const films = brand.films ?? [];
  const heroCover = Boolean(brand.heroImage) && brand.heroFit === "cover";

  return (
    <>
      <SiteHeader />
      <main id="main" className="brand-profile wrap">
        <section className="brand-profile-hero">
          <div className="brand-profile-copy">
            <h1>{brand.name.toUpperCase()}</h1>
            {brand.headline ? <p className="brand-introduction">{brand.headline}</p> : null}
            <p className="brand-introduction">{brand.description}</p>
            <Link className="button red" href="/customise">
              Build Your Rifle <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className={`brand-profile-mark${brand.logoDark ? " dark-logo" : ""}${heroCover ? " has-photo" : ""}`}>
            {brand.heroImage ? (
              <img
                className="brand-mark-photo"
                src={brand.heroImage}
                alt={brand.heroAlt || brand.name}
              />
            ) : null}
          </div>
        </section>

        {brand.story.length ? (
          <section id="brand-story" className="brand-story">
            <div>
              {brand.story.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        ) : null}

        <BrandMedia gallery={gallery} films={films} />

        {items.length ? (
          <section id="brand-collection" className="brand-range-section">
            <div className="collection-grid">
              {items.map((item, index) => (
                <ProductCard item={item} index={index} key={item.slug} />
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}

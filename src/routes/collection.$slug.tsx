import { usePublishedContent } from "@/lib/use-published-content";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { ProductCard } from "@/components/product-card";
import { brandPath } from "@/lib/catalogue";

export const Route = createFileRoute("/collection/$slug")({
  loader: ({ params, context }) => {
    const { brands = [], collection = [] } = context.publishedContent ?? {};
    const item = collection.find((entry) => entry.slug === params.slug);
    if (!item) throw notFound();
    const brand = brands.find((entry) => entry.slug === item.brandSlug);
    if (!brand) throw notFound();
    return { item, brand };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `${loaderData.brand.name} ${loaderData.item.name} | Custom Nation` : "Collection",
      },
    ],
  }),
  component: CollectionItemPage,
});

function CollectionItemPage() {
  const { item, brand } = Route.useLoaderData();
  const { collection } = usePublishedContent();
  const related = collection.filter((p) => p.brandSlug === item.brandSlug && p.slug !== item.slug).slice(0, 3);
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap product-detail">
        <div className="breadcrumb">
          <Link href="/brands">Our Brands</Link>
          {brand.relationship === "associated" ? (
            <>
              <span>/</span>
              <Link href="/brands/associated">Associated Brands</Link>
            </>
          ) : null}
          <span>/</span>
          <Link href={brandPath(brand.slug)}>{brand.name}</Link>
          <span>/</span>
          {item.name}
        </div>
        <div
          className={`product-detail-visual range-${item.imageKind || "product"}-image ${item.imageDark ? "dark-logo" : ""}`}
        >
          {item.image ? (
            <img
              src={item.image}
              alt={item.imageAlt || `${item.brand} ${item.name}`}
              width={item.width}
              height={item.height}
            />
          ) : (
            <strong className="brand-wordmark">{brand.shortName}</strong>
          )}
          <span className="image-caption">
            {item.imageKind === "brand"
              ? `${item.brand.toUpperCase()} / BRAND MARK`
              : item.imageKind === "editorial"
                ? item.imageAlt
                : `${item.brand.toUpperCase()} / ${item.category.toUpperCase()}`}
          </span>
        </div>
        <div className="detail-copy">
          <div>
            <div className="eyebrow">
              <span className="red-line" />
              {item.category.toUpperCase()}
            </div>
            <h1>{item.name.toUpperCase()}</h1>
          </div>
          <div>
            <p>{item.description}</p>
            {item.editorial && <p className="range-editorial">{item.editorial}</p>}
            <dl className="range-facts">
              <div>
                <dt>Brand</dt>
                <dd>{brand.name}</dd>
              </div>
              <div>
                <dt>Origin</dt>
                <dd>{brand.origin}</dd>
              </div>
              <div>
                <dt>Collection</dt>
                <dd>{item.category}</dd>
              </div>
            </dl>
            <Link className="text-link" href={brandPath(brand.slug)}>
              {brand.relationship === "associated"
                ? `See ${brand.shortName} on Associated Brands`
                : `Explore ${brand.shortName}`}{" "}
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
        {related.length > 0 && (
          <section className="related-products">
            <div className="directory-heading">
              <h2>MORE FROM {brand.shortName.toUpperCase()}.</h2>
              <Link className="text-link" href={brandPath(brand.slug)}>
                View this brand <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="collection-grid">
              {related.map((p, i) => (
                <ProductCard key={p.slug} item={p} index={i} />
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

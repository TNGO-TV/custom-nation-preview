import { useEffect } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { ProductCard } from "@/components/product-card";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/brands_/associated")({
  head: () =>
    pageHead(
      "Associated Brands | Custom Nation",
      "Beyond our exclusive partnerships, the story continues: American specialists, German manufacturing history and South African design. Meet our associated brands.",
      "/brands/associated",
    ),
  component: AssociatedBrandsPage,
});

function AssociatedBrandsPage() {
  const { associatedBrands, collection } = usePublishedContent();
  const hash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  const items = collection.filter((item) => associatedBrands.some((brand) => brand.slug === item.brandSlug));

  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro
          number="THE WIDER PORTFOLIO"
          title="ASSOCIATED BRANDS."
          description="Beyond our exclusive partnerships, the story continues: American specialists, German manufacturing history and South African design. Meet our associated brands."
        />
        <div className="wrap brand-group-navigation">
          <Link className="text-link" href="/brands">
            Meet our exclusive partners <ArrowUpRight size={17} />
          </Link>
        </div>
        <BrandDirectory relationship="associated" />
        {items.length ? (
          <section className="wrap associated-collection">
            <div className="directory-heading">
              <div>
                <div className="eyebrow">THE COLLECTION</div>
                <h2>FROM THESE MANUFACTURERS.</h2>
              </div>
            </div>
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

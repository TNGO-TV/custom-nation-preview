import { createFileRoute } from "@tanstack/react-router";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/brands")({
  head: () =>
    pageHead(
      "Brands | Custom Nation",
      "Hardy Rifle, Grayboe, IBI, American Rifle Company, Falcon, VOERE and HST.",
      "/brands",
      { index: !COMING_SOON_ONLY },
    ),
  component: BrandsPage,
});

function BrandsPage() {
  const { exclusiveBrands } = usePublishedContent();
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <section className="wrap" style={{ paddingTop: 48 }}>
          <h1>Exclusive manufacturers.</h1>
          <p>{exclusiveBrands.length} houses. One South African company.</p>
          <Link className="text-link" href="/brands/associated">
            Associated brands
          </Link>
        </section>
        <BrandDirectory relationship="exclusive" />
      </main>
      <SiteFooter />
    </>
  );
}

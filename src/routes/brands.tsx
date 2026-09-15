import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/brands")({
  head: () =>
    pageHead(
      "Our brands | Custom Nation",
      "Hardy Rifle, Grayboe, IBI Precision Systems, American Rifle Company, Falcon, VOERE, HST Mechanik — exclusive partners.",
      "/brands",
    ),
  component: BrandsPage,
});

function BrandsPage() {
  const { exclusiveBrands } = usePublishedContent();
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro
          number="THE MANUFACTURERS"
          title="OUR BRANDS."
          description={`${exclusiveBrands.length} exclusive partners. Meet the manufacturers behind our partnerships.`}
        />
        <div className="wrap brand-group-navigation">
          <Link className="text-link" href="/brands/associated">
            Explore Associated Brands <ArrowUpRight size={17} />
          </Link>
        </div>
        <BrandDirectory relationship="exclusive" />
      </main>
      <SiteFooter />
    </>
  );
}

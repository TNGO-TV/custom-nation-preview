import { useEffect } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/brands_/associated")({
  head: () =>
    pageHead(
      "Associated Brands | Custom Nation",
      "Lone Peak, Terminus, Faxon, Warrior, TriggerTech, Borden, PROOF Research, Lothar Walther and the rest of the associated bench.",
      "/brands/associated",
      { index: !COMING_SOON_ONLY },
    ),
  component: AssociatedBrandsPage,
});

function AssociatedBrandsPage() {
  const { associatedBrands } = usePublishedContent();
  const hash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <section className="wrap" style={{ paddingTop: 48 }}>
          <h1>ASSOCIATED BRANDS.</h1>
          <p>{associatedBrands.length} manufacturers we build with that sit beside the exclusive pages.</p>
          <Link className="text-link" href="/brands">
            Exclusive brands
          </Link>
        </section>
        <BrandDirectory relationship="associated" />
      </main>
      <SiteFooter />
    </>
  );
}

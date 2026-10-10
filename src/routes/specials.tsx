import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SalesIndex } from "@/components/sales-template";
import { SpecialsHotspotBanners } from "@/components/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { salesPage } from "@/lib/sales-page";

export const Route = createFileRoute("/specials")({
  head: () =>
    pageHead(
      "Current specials | Custom Nation",
      salesPage.description,
      "/specials",
      { index: !COMING_SOON_ONLY },
    ),
  component: SpecialsPage,
});

function SpecialsPage() {
  const published = usePublishedContent();
  const layout = published.sales ?? salesPage;
  const offers = (published.specials ?? []).filter((item) => item.active !== false);

  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page specials-page">
        <PageIntro number="SALES" title={layout.title} description={layout.description} />
        <SpecialsHotspotBanners />
        <SalesIndex offers={offers} layout={layout} />
      </main>
      <SiteFooter />
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { RifleConfigurator } from "@/components/rifle-configurator";
import { useConfiguratorSession } from "@/components/configurator-session";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/customise")({
  head: () => {
    const seo = seoForPath("/customise")!;
    return pageHead(seo.title, seo.description, "/customise", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: CustomisePage,
});

function CustomisePage() {
  const { client, terms } = useConfiguratorSession();
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageIntro className="page-intro-build" number="Build" title="Build this rifle." description="Stock. Action. Barrel. Trigger." />
        <RifleConfigurator terms={terms} client={client} />
      </main>
      <SiteFooter />
    </>
  );
}

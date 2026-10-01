import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { RifleConfigurator } from "@/components/rifle-configurator";
import { useConfiguratorSession } from "@/components/configurator-session";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/customise")({
  head: () =>
    pageHead(
      "Build Your Rifle | Custom Nation",
      "Build a custom precision rifle. Stock, action, barrel, trigger. A quote is not an order.",
      "/customise",
      { image: "https://customnation.co.za/images/brand-photography/grayboe/eagle-lifestyle-0G7A2874.jpg", index: true },
    ),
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

import { createFileRoute } from "@tanstack/react-router";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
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
        <PageIntro number="Build" title="Build this rifle." description="Stock. Action. Barrel. Trigger." />
        <RifleConfigurator terms={terms} client={client} />
        <section className="wrap section" style={{ paddingTop: 0 }}>
          <p className="eyebrow">
            <span className="red-line" />
            After the rifle
          </p>
          <h2>Add a can or glass.</h2>
          <p>Those desks open after launch. The rifle build stops at the trigger.</p>
          <div className="house-deals-actions" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link className="button dark" href="/suppressors">
              Suppressors
            </Link>
            <Link className="button dark" href="/optics">
              Optics
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

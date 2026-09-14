import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { RifleConfigurator } from "@/components/rifle-configurator";
import { ClientAuthGate, type ClientSession } from "@/components/client-auth";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";

export const Route = createFileRoute("/customise")({
  head: () => ({ meta: [{ title: "Build Your Rifle | Custom Nation" }] }),
  component: CustomisePage,
});

function CustomisePage() {
  const [terms, setTerms] = useState(DEFAULT_CONFIGURATOR_TERMS);
  const [client, setClient] = useState<ClientSession | null>(null);
  useEffect(() => {
    fetch("/api/quote?catalogue=1")
      .then((r) => r.json())
      .then((data) => {
        if (data?.terms) setTerms(data.terms);
      })
      .catch(() => undefined);
  }, []);
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageIntro
          number="CUSTOMISE"
          title="BUILD YOUR RIFLE."
          description="Seven steps. Photos of each option. Verified clients only. A quote is not an order."
        />
        <ClientAuthGate onReady={setClient}>{client ? <RifleConfigurator terms={terms} client={client} /> : null}</ClientAuthGate>
      </main>
      <SiteFooter />
    </>
  );
}

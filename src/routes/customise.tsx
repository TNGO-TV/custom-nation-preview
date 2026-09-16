import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { RifleConfigurator } from "@/components/rifle-configurator";
import type { ClientSession } from "@/components/client-auth";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/customise")({
  head: () =>
    pageHead(
      "Build Your Rifle | Custom Nation",
      "Build a custom precision rifle. Choose a Hardy, Grayboe, ARC or Warrior stock, then action, barrel and trigger. A quote is not an order.",
      "/customise",
      { image: "https://customnation.co.za/images/configurator/hardy-hybrid.png", index: true },
    ),
  component: CustomisePage,
});

const guestClient: ClientSession = {
  id: "guest",
  name: "",
  email: "",
  phone: "",
  city: "",
  phone_verified: false,
};

function CustomisePage() {
  const [terms, setTerms] = useState(DEFAULT_CONFIGURATOR_TERMS);
  const [client, setClient] = useState<ClientSession>(guestClient);
  useEffect(() => {
    fetch("/api/quote?catalogue=1")
      .then((r) => r.json())
      .then((data) => {
        if (data?.terms) setTerms(data.terms);
        if (data?.user) setClient(data.user);
      })
      .catch(() => undefined);
  }, []);
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageIntro
          number="Build"
          title="Build this rifle."
          description="Stock, action, barrel, trigger, glass. We quote. A quote is not an order."
        />
        <RifleConfigurator terms={terms} client={client} />
      </main>
      <SiteFooter />
    </>
  );
}

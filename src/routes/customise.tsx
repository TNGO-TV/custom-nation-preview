import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { RifleConfigurator } from "@/components/rifle-configurator";
import { useClientSession, type ClientSession } from "@/components/client-auth";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";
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
  const { user } = useClientSession();
  const [catalogueUser, setCatalogueUser] = useState<ClientSession | null>(null);
  useEffect(() => {
    fetch("/api/quote?catalogue=1")
      .then((r) => r.json())
      .then((data) => {
        if (data?.terms) setTerms(data.terms);
        if (data?.user) setCatalogueUser(data.user);
      })
      .catch(() => undefined);
  }, []);
  const client = user?.phone_verified ? user : catalogueUser?.phone_verified ? catalogueUser : guestClient;
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageIntro number="Build" title="Build this rifle." description="Stock. Action. Barrel. Trigger." />
        <RifleConfigurator terms={terms} client={client} />
      </main>
      <SiteFooter />
    </>
  );
}

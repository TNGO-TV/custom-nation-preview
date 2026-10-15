import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SpecialsPageBody } from "@/components/specials-page";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { salesPage } from "@/lib/sales-page";

export const Route = createFileRoute("/specials")({
  head: () =>
    pageHead(
      "Current rifle specials in South Africa | Custom Nation",
      salesPage.description || "Full rifle builds on special at Custom Nation. ARC, Grayboe, ACC Elite, Premier Gen 2 and HNT26. Ask for a quote.",
      "/specials",
      {
        index: !COMING_SOON_ONLY,
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Specials", path: "/specials" },
        ],
      },
    ),
  component: SpecialsPage,
});

function SpecialsPage() {
  return (
    <>
      <SiteHeader overlay />
      <SpecialsPageBody />
      <SiteFooter />
    </>
  );
}

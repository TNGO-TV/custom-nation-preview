import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SpecialsPageBody } from "@/components/specials-page";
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
  return (
    <>
      <SiteHeader overlay />
      <SpecialsPageBody />
      <SiteFooter />
    </>
  );
}

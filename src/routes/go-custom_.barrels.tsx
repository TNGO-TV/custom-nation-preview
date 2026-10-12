import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barrels")({
  head: () =>
    pageHead(
      "Barrels | Custom Nation",
      "Barrels we quote with a Custom Nation rifle.",
      "/go-custom/barrels",
    ),
  component: Page,
});

function Page() {
  return (
    <>
      <SiteHeader overlay />
      <GoCustomPage kind="barrels" />
      <SiteFooter />
    </>
  );
}

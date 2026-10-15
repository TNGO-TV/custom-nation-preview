import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barrels")({
  head: () =>
    pageHead(
      "Custom rifle barrels in South Africa | Custom Nation",
      "IBI, Lothar Walther, Proof and the other barrels Custom Nation quotes on a rifle. Pick a contour and a chamber. The price is sent with the quote.",
      "/go-custom/barrels",
      {
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Go Custom", path: "/go-custom/barrels" },
          { name: "Barrels", path: "/go-custom/barrels" },
        ],
      },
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

import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/actions")({
  head: () =>
    pageHead(
      "Custom rifle actions in South Africa | Custom Nation",
      "Actions Custom Nation quotes with a rifle: Lone Peak, ARC, HST, Terminus and the rest of the house list. Ask for a build. Prices stay off the page.",
      "/go-custom/actions",
      {
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Go Custom", path: "/go-custom/actions" },
          { name: "Actions", path: "/go-custom/actions" },
        ],
      },
    ),
  component: Page,
});

function Page() {
  return (
    <>
      <SiteHeader overlay />
      <GoCustomPage kind="actions" />
      <SiteFooter />
    </>
  );
}

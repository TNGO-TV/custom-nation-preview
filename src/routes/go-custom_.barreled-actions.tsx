import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barreled-actions")({
  head: () =>
    pageHead(
      "Barreled actions in South Africa | Custom Nation",
      "A barreled action as one piece: the action and the barrel chambered and fitted, quoted by Custom Nation in South Africa. No public price on the page.",
      "/go-custom/barreled-actions",
      {
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Go Custom", path: "/go-custom/barreled-actions" },
          { name: "Barreled actions", path: "/go-custom/barreled-actions" },
        ],
      },
    ),
  component: Page,
});

function Page() {
  return (
    <>
      <SiteHeader overlay />
      <GoCustomPage kind="barreled-actions" />
      <SiteFooter />
    </>
  );
}

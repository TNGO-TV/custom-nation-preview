import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/actions")({
  head: () =>
    pageHead(
      "Actions | Custom Nation",
      "Actions we quote with a Custom Nation rifle.",
      "/go-custom/actions",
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

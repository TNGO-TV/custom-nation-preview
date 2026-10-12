import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barreled-actions")({
  head: () =>
    pageHead(
      "Barreled Actions | Custom Nation",
      "Barreled actions we quote as one piece.",
      "/go-custom/barreled-actions",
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

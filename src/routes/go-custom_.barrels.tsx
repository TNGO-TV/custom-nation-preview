import { createFileRoute } from "@tanstack/react-router";
import { GoCustomPage } from "@/components/go-custom-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barrels")({
  head: () => {
    const seo = seoForPath("/go-custom/barrels")!;
    return pageHead(seo.title, seo.description, "/go-custom/barrels", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Go Custom", path: "/go-custom/barrels" },
        { name: "Barrels", path: "/go-custom/barrels" },
      ],
    });
  },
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

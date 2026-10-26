import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SpecialsPageBody } from "@/components/specials-page";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/specials")({
  head: () => {
    const seo = seoForPath("/specials")!;
    return pageHead(seo.title, seo.description, "/specials", {
      index: !COMING_SOON_ONLY,
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Specials", path: "/specials" },
      ],
    });
  },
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

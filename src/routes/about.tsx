import { createFileRoute } from "@tanstack/react-router";
import { AboutPageBody } from "@/components/about-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => {
    const seo = seoForPath("/about")!;
    return pageHead(seo.title, seo.description, "/about", {
      index: !COMING_SOON_ONLY,
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <SiteHeader overlay />
      <AboutPageBody />
      <SiteFooter />
    </>
  );
}

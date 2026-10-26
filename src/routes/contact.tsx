import { createFileRoute } from "@tanstack/react-router";
import { ContactPageBody } from "@/components/contact-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => {
    const seo = seoForPath("/contact")!;
    return pageHead(seo.title, seo.description, "/contact", {
      index: !COMING_SOON_ONLY,
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: ContactPage,
});

function ContactPage() {
  return (
    <>
      <SiteHeader overlay />
      <ContactPageBody />
      <SiteFooter />
    </>
  );
}

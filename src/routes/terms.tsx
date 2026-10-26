import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import terms from "@/content/legal/terms-and-conditions.md?raw";


export const Route = createFileRoute("/terms")({
  head: () => {
    const seo = seoForPath("/terms")!;
    return pageHead(seo.title, seo.description, "/terms", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: TermsPage,
});

function TermsPage() {
  return (
    <InnerPage
      number="Legal"
      title="Terms and Conditions."
      description="Purchases and orders. The Tactical Nation, Inc. Effective 2026-09-27."
    >
      <LegalDocument markdown={terms} />
    </InnerPage>
  );
}

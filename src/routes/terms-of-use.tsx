import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import termsOfUse from "@/content/legal/terms-of-use.md?raw";


export const Route = createFileRoute("/terms-of-use")({
  head: () => {
    const seo = seoForPath("/terms-of-use")!;
    return pageHead(seo.title, seo.description, "/terms-of-use", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: TermsOfUsePage,
});

function TermsOfUsePage() {
  return (
    <InnerPage
      number="Legal"
      title="Terms of Use."
      description="Website access. The Tactical Nation, Inc. Effective 2026-09-27."
    >
      <LegalDocument markdown={termsOfUse} />
    </InnerPage>
  );
}

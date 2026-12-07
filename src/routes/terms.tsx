import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import { usePublishedContent } from "@/lib/use-published-content";
import { ensureTermsHasOrderAcknowledgment } from "@/lib/cms-normalizers";
import { ORDER_TERMS_HEADING } from "@/lib/order-terms";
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
  const { cmsPages } = usePublishedContent();
  const rawMarkdown = typeof cmsPages?.terms?.markdown === "string" && cmsPages.terms.markdown.trim() ? cmsPages.terms.markdown : terms;
  // Never allow a CMS override to strip Jonathan's verbatim 5-point Order & Import Acknowledgment.
  const cmsMarkdown = rawMarkdown.includes(ORDER_TERMS_HEADING) ? rawMarkdown : ensureTermsHasOrderAcknowledgment(rawMarkdown);
  const cmsSubtitle =
    typeof cmsPages?.terms?.subtitle === "string" && cmsPages.terms.subtitle.trim()
      ? cmsPages.terms.subtitle
      : "Purchases, imports and orders. Custom Nation (Pty) Ltd & The Tactical Nation, Inc. Effective 2026-12-06.";
  return (
    <InnerPage number="Legal" title="Terms and Conditions." description={cmsSubtitle}>
      <LegalDocument markdown={cmsMarkdown} />
    </InnerPage>
  );
}

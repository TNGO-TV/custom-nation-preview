import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import { usePublishedContent } from "@/lib/use-published-content";
import privacyNotice from "@/content/legal/privacy-notice.md?raw";

export const Route = createFileRoute("/privacy")({
  head: () => {
    const seo = seoForPath("/privacy")!;
    return pageHead(seo.title, seo.description, "/privacy", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: PrivacyPage,
});

function PrivacyPage() {
  const { cmsPages } = usePublishedContent();
  const cmsMarkdown =
    typeof cmsPages?.privacy?.markdown === "string" && cmsPages.privacy.markdown.trim()
      ? cmsPages.privacy.markdown
      : privacyNotice;
  const cmsSubtitle =
    typeof cmsPages?.privacy?.subtitle === "string" && cmsPages.privacy.subtitle.trim()
      ? cmsPages.privacy.subtitle
      : "The Tactical Nation, Inc. Effective 2026-09-27.";
  return (
    <InnerPage number="Legal" title="Privacy Notice." description={cmsSubtitle}>
      <LegalDocument markdown={cmsMarkdown} />
    </InnerPage>
  );
}

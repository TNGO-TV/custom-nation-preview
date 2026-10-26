import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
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
  return (
    <InnerPage
      number="Legal"
      title="Privacy Notice."
      description="The Tactical Nation, Inc. Effective 2026-09-27."
    >
      <LegalDocument markdown={privacyNotice} />
    </InnerPage>
  );
}

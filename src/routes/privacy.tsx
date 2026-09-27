import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { pageHead } from "@/lib/seo";
import privacyNotice from "@/content/legal/privacy-notice.md?raw";

const DESCRIPTION =
  "Privacy Notice for Custom Nation, operated by The Tactical Nation, Inc.";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead("Privacy Notice | Custom Nation", DESCRIPTION, "/privacy"),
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

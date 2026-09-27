import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { LegalDocument } from "@/components/legal-document";
import { pageHead } from "@/lib/seo";
import termsOfUse from "@/content/legal/terms-of-use.md?raw";

const DESCRIPTION =
  "Terms of Use for the Custom Nation website, operated by The Tactical Nation, Inc.";

export const Route = createFileRoute("/terms-of-use")({
  head: () => pageHead("Terms of Use | Custom Nation", DESCRIPTION, "/terms-of-use"),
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

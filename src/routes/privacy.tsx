import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead(
      "Privacy | Custom Nation",
      "Privacy policy for Custom Nation (Pty) Ltd, South Africa.",
      "/privacy",
    ),
  component: () => (
    <InnerPage number="Legal" title="Privacy." description="Custom Nation (Pty) Ltd. South Africa." />
  ),
});

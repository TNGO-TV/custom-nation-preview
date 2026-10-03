import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/barreled-actions")({
  head: () =>
    pageHead(
      "Barreled Actions | Custom Nation",
      "Barreled action pages open after launch.",
      "/barreled-actions",
    ),
  component: BarreledActionsPage,
});

function BarreledActionsPage() {
  return (
    <InnerPage
      number="Actions"
      title="Barreled Actions."
      description="This page opens after launch."
    />
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/suppressors")({
  head: () =>
    pageHead(
      "Suppressors | Custom Nation",
      "Suppressor pages open after launch. Ask for a can with your rifle quote.",
      "/suppressors",
    ),
  component: SuppressorsPage,
});

function SuppressorsPage() {
  return (
    <InnerPage
      number="Cans"
      title="Suppressors."
      description="This page opens after launch. Put the can you want in the quote note for now."
    />
  );
}

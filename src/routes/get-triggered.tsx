import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/get-triggered")({
  head: () =>
    pageHead(
      "Get Triggered | Custom Nation",
      "Get Triggered pages open after launch.",
      "/get-triggered",
    ),
  component: GetTriggeredPage,
});

function GetTriggeredPage() {
  return (
    <InnerPage
      number="Triggers"
      title="Get Triggered."
      description="This page opens after launch."
    />
  );
}

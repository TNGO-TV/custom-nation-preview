import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/optics")({
  head: () =>
    pageHead(
      "Optics | Custom Nation",
      "Optics pages open after launch. Falcon and other glass will sit here.",
      "/optics",
    ),
  component: OpticsPage,
});

function OpticsPage() {
  return (
    <InnerPage
      number="Glass"
      title="Optics."
      description="This page opens after launch. Falcon and other glass will sit here. Put the optic you want in the quote note for now."
    />
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/get-triggered")({
  head: () =>
    pageHead(
      "Get Triggered | Custom Nation",
      "Triggers we quote with a Custom Nation rifle.",
      "/get-triggered",
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Triggers"
      title="Get Triggered."
      intro="Triggers from the catalogue. Choose one in the builder, or ask and we will quote the model you want."
      items={shelfItems("triggers")}
    />
  );
}

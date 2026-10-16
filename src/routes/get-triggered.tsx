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
      { index: false },
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Triggers"
      title="Get Triggered."
      kind="triggers"
      intro="Triggers we quote with a rifle. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("triggers")}
    />
  );
}

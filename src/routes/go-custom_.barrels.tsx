import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barrels")({
  head: () =>
    pageHead(
      "Barrels | Custom Nation",
      "Barrels we quote with a Custom Nation rifle.",
      "/go-custom/barrels",
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Go Custom"
      title="Barrels."
      kind="barrels"
      intro="Barrels we quote with an action. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("barrels")}
    />
  );
}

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
      intro="Barrels from the catalogue, ready to quote with an action. The CRM is mapping the rest of the line onto these tiles."
      items={shelfItems("barrels")}
    />
  );
}

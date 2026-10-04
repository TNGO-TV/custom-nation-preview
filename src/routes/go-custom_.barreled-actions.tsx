import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/barreled-actions")({
  head: () =>
    pageHead(
      "Barreled Actions | Custom Nation",
      "Barreled actions we quote as one piece.",
      "/go-custom/barreled-actions",
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Go Custom"
      title="Barreled actions."
      kind="barreled-actions"
      intro="An action and a barrel, quoted as one piece. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("barreled-actions")}
    />
  );
}

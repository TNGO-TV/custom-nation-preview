import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/go-custom_/actions")({
  head: () =>
    pageHead(
      "Actions | Custom Nation",
      "Actions we quote with a Custom Nation rifle.",
      "/go-custom/actions",
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Go Custom"
      title="Actions."
      kind="actions"
      intro="Actions we quote with a rifle. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("actions")}
    />
  );
}

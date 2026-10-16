import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/suppressors")({
  head: () =>
    pageHead(
      "Suppressors | Custom Nation",
      "Suppressors we quote with a Custom Nation rifle.",
      "/suppressors",
      { index: false },
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Cans"
      title="Suppressors."
      kind="suppressors"
      intro="Suppressors we quote with a rifle. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("suppressors")}
    />
  );
}

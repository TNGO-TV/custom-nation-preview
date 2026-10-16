import { createFileRoute } from "@tanstack/react-router";
import { CategoryShelfPage } from "@/components/category-shelf-page";
import { shelfItems } from "@/lib/category-shelf";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/optics")({
  head: () =>
    pageHead(
      "Optics | Custom Nation",
      "Optics we quote with a Custom Nation rifle.",
      "/optics",
      { index: false },
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Glass"
      title="Optics."
      kind="optics"
      intro="Optics we quote with a rifle. A product for sale in this category appears here, and its price is the sales price."
      items={shelfItems("optics")}
    />
  );
}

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
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Cans"
      title="Suppressors."
      intro="Cans from the catalogue, quoted with the rifle. The tiles are the published suppressor line."
      items={shelfItems("suppressors")}
    />
  );
}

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
    ),
  component: Page,
});

function Page() {
  return (
    <CategoryShelfPage
      number="Glass"
      title="Optics."
      intro="Glass from the catalogue. Put the optic on the quote with the rifle. More models appear as they are mapped."
      items={shelfItems("optics")}
    />
  );
}

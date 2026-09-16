import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "Our World | Custom Nation" }] }),
  component: () => (
    <InnerPage
      number="OUR WORLD"
      title="South Africa. Exclusive houses."
      description="Custom Nation has branches across the country. The rifles come from the workshops behind the names."
    />
  ),
});

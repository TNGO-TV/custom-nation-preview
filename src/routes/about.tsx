import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "Our World | Custom Nation" }] }),
  component: () => (
    <InnerPage
      number="OUR WORLD"
      title="PRETORIA ROOTS. GLOBAL PARTNERS."
      description="From our home in Pretoria to the workshops behind the names. This is Custom Nation."
    />
  ),
});

import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonHome } from "@/components/coming-soon-home";
import { FullHome } from "@/components/full-home";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      COMING_SOON_ONLY
        ? "Coming Soon | Custom Nation"
        : "Custom Nation — Built on excellence.",
      COMING_SOON_ONLY
        ? "Custom Nation is a precision rifle house in South Africa. Exclusive manufacturers. Quoted from Custom Nation."
        : "Custom Nation. Built on excellence. Exclusive manufacturers in South Africa. Customise a rifle.",
      "/",
    ),
  component: Home,
});

function Home() {
  return COMING_SOON_ONLY ? <ComingSoonHome /> : <FullHome />;
}

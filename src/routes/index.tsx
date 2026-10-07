import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonHome } from "@/components/coming-soon-home";
import { FullHome } from "@/components/full-home";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { useComingSoon } from "@/lib/use-coming-soon";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: ({ matches }) =>
    pageHead(
      COMING_SOON_ONLY && !matches[0]?.context.staffPreview
        ? "Coming soon | Custom Nation"
        : "Custom Nation — Built on excellence.",
      COMING_SOON_ONLY && !matches[0]?.context.staffPreview
        ? "Custom Nation is moving customnation.co.za onto a new home. Reach the team by email or phone."
        : "Custom Nation. Built on excellence. Exclusive manufacturers in South Africa. Build a rifle.",
      "/",
      { index: !COMING_SOON_ONLY },
    ),
  component: Home,
});

function Home() {
  const comingSoon = useComingSoon();
  return comingSoon ? <ComingSoonHome /> : <FullHome />;
}

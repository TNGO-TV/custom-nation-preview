import { createFileRoute } from "@tanstack/react-router";
import { FullHome } from "@/components/full-home";
import { PUBLIC_BRAND_LINE, PUBLIC_HEADLINE, PublicHome } from "@/components/public-home";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { loadNewsArticles } from "@/lib/news-loader";
import { useComingSoon } from "@/lib/use-coming-soon";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  /** Published news only (same source as /news); seed drafts never show on the homepage. */
  loader: async () => ({ articles: await loadNewsArticles() }),
  head: ({ matches }) => {
    const publicHome = COMING_SOON_ONLY && !matches[0]?.context.staffPreview;
    return pageHead(
      publicHome ? PUBLIC_HEADLINE : "Custom Nation — Built on excellence.",
      publicHome
        ? PUBLIC_BRAND_LINE
        : "Custom Nation. Built on excellence. Exclusive manufacturers in South Africa. Build a rifle.",
      "/",
      { index: !COMING_SOON_ONLY },
    );
  },
  component: Home,
});

function Home() {
  const comingSoon = useComingSoon();
  const { articles } = Route.useLoaderData();
  return comingSoon ? <PublicHome articles={articles} /> : <FullHome />;
}

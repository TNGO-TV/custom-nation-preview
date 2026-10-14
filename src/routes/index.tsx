import { createFileRoute } from "@tanstack/react-router";
import { PUBLIC_BRAND_LINE, PUBLIC_HEADLINE, PublicHome } from "@/components/public-home";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { loadNewsArticles } from "@/lib/news-loader";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  /** Published news only (same source as /news); seed drafts never show on the homepage. */
  loader: async () => ({ articles: await loadNewsArticles() }),
  /** The Figma homepage is THE homepage, before and after launch (Jonathan, 14 Oct 2026). Never swap it out. */
  head: () => pageHead(PUBLIC_HEADLINE, PUBLIC_BRAND_LINE, "/", { index: !COMING_SOON_ONLY }),
  component: Home,
});

function Home() {
  const { articles } = Route.useLoaderData();
  return <PublicHome articles={articles} />;
}

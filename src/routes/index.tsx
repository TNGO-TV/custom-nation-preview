import { createFileRoute } from "@tanstack/react-router";
import { COMING_SOON_DESCRIPTION, COMING_SOON_TITLE, ComingSoonHome } from "@/components/coming-soon-home";
import { HERO_PHOTO, PUBLIC_BRAND_LINE, PUBLIC_HEADLINE, PublicHome } from "@/components/public-home";
import { COMING_SOON_ONLY, DEV_SHOW_SITE, PREVIEW_SITE } from "@/lib/coming-soon-gate";
import { loadNewsArticles } from "@/lib/news-loader";
import { pageHead } from "@/lib/seo";
import { useComingSoon } from "@/lib/use-coming-soon";

export const Route = createFileRoute("/")({
  /** Published news only (same source as /news); seed drafts never show on the homepage. */
  loader: async () => ({ articles: await loadNewsArticles() }),
  head: () =>
    COMING_SOON_ONLY && !PREVIEW_SITE && !DEV_SHOW_SITE
      ? pageHead(COMING_SOON_TITLE, COMING_SOON_DESCRIPTION, "/", { index: false })
      : pageHead(
          PUBLIC_HEADLINE,
          `Rooted in South Africa. Connected to the world. ${PUBLIC_BRAND_LINE}`,
          "/",
          { index: true, lcp: HERO_PHOTO },
        ),
  component: Home,
});

function Home() {
  const comingSoon = useComingSoon();
  const { articles } = Route.useLoaderData();
  if (comingSoon) return <ComingSoonHome />;
  return <PublicHome articles={articles} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { COMING_SOON_DESCRIPTION, COMING_SOON_TITLE, ComingSoonHome } from "@/components/coming-soon-home";
import { PublicHome } from "@/components/public-home";
import { COMING_SOON_ONLY, DEV_SHOW_SITE, PREVIEW_SITE } from "@/lib/coming-soon-gate";
import { loadNewsArticles } from "@/lib/news-loader";
import { HOME_SEO } from "@/lib/public-seo";
import { organizationJsonLd, pageHead } from "@/lib/seo";
import { useComingSoon } from "@/lib/use-coming-soon";

export const Route = createFileRoute("/")({
  /** Published news only (same source as /news); seed drafts never show on the homepage. */
  loader: async () => ({ articles: await loadNewsArticles() }),
  head: () =>
    COMING_SOON_ONLY && !PREVIEW_SITE && !DEV_SHOW_SITE
      ? pageHead(COMING_SOON_TITLE, COMING_SOON_DESCRIPTION, "/", { index: false })
      : pageHead(HOME_SEO.title, HOME_SEO.description, "/", {
          index: true,
          image: HOME_SEO.image,
          imageAlt: HOME_SEO.imageAlt,
          lcp: HOME_SEO.lcp,
          jsonLd: [organizationJsonLd()],
        }),
  component: Home,
});

function Home() {
  const comingSoon = useComingSoon();
  const { articles } = Route.useLoaderData();
  if (comingSoon) return <ComingSoonHome />;
  return <PublicHome articles={articles} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { NewsIndexView } from "@/components/news-page";
import { loadNewsArticles } from "@/lib/news-loader";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news")({
  loader: async () => ({ articles: await loadNewsArticles() }),
  head: () => {
    const seo = seoForPath("/news")!;
    return pageHead(seo.title, seo.description, "/news", {
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: NewsIndex,
});

function NewsIndex() {
  const { articles } = Route.useLoaderData();
  return <NewsIndexView articles={articles} />;
}

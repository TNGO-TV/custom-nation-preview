import { createFileRoute } from "@tanstack/react-router";
import { NewsIndexView } from "@/components/news-page";
import { loadNewsArticles } from "@/lib/news-loader";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news")({
  loader: async () => ({ articles: await loadNewsArticles() }),
  head: () =>
    pageHead(
      "News | Custom Nation",
      "Latest industry news, new arrivals, specials and trends from Custom Nation.",
      "/news",
    ),
  component: NewsIndex,
});

function NewsIndex() {
  const { articles } = Route.useLoaderData();
  return <NewsIndexView articles={articles} />;
}

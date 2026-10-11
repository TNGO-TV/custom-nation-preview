import { createFileRoute, notFound } from "@tanstack/react-router";
import { NewsArticleView } from "@/components/news-page";
import { loadNewsArticles } from "@/lib/news-loader";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news_/$slug")({
  loader: async ({ params }) => {
    const articles = await loadNewsArticles();
    const article = articles.find((item) => item.slug === params.slug);
    if (!article) throw notFound();
    return { article, others: articles.filter((item) => item.slug !== article.slug).slice(0, 3) };
  },
  head: ({ loaderData }) => {
    const image = loaderData?.article.image;
    return pageHead(
      loaderData?.article.seoTitle || `${loaderData?.article.name ?? "News"} | Custom Nation`,
      loaderData?.article.seoDescription || loaderData?.article.description || "",
      `/news/${loaderData?.article.slug ?? ""}`,
      image ? { image: image.startsWith("http") ? image : `https://customnation.co.za${image}` } : undefined,
    );
  },
  component: NewsArticle,
});

function NewsArticle() {
  const { article, others } = Route.useLoaderData();
  return <NewsArticleView article={article} others={others} />;
}

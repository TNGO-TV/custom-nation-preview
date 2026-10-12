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
    const article = loaderData?.article;
    const image = article?.image ? (article.image.startsWith("http") ? article.image : `https://customnation.co.za${article.image}`) : undefined;
    const head = pageHead(
      article?.seoTitle || `${article?.name ?? "News"} | Custom Nation`,
      article?.seoDescription || article?.description || "",
      `/news/${article?.slug ?? ""}`,
      image ? { image } : undefined,
    );
    if (!article) return head;
    // Google's article markup. "<" is escaped so article text can never close the script tag.
    const jsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: article.name.slice(0, 110),
      description: article.seoDescription || article.description,
      datePublished: article.publishedAt,
      dateModified: article.publishedAt,
      mainEntityOfPage: `https://customnation.co.za/news/${article.slug}`,
      ...(image ? { image: [image] } : {}),
      author: { "@type": "Organization", name: "Custom Nation", url: "https://customnation.co.za" },
      publisher: {
        "@type": "Organization",
        name: "Custom Nation",
        url: "https://customnation.co.za",
      },
    }).replace(/</g, "\\u003c");
    return {
      ...head,
      meta: head.meta.map((tag) => ("property" in tag && tag.property === "og:type" ? { ...tag, content: "article" } : tag)),
      scripts: [{ type: "application/ld+json", children: jsonLd }],
    };
  },
  component: NewsArticle,
});

function NewsArticle() {
  const { article, others } = Route.useLoaderData();
  return <NewsArticleView article={article} others={others} />;
}

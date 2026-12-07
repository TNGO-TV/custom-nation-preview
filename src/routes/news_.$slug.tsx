import { createFileRoute, notFound } from "@tanstack/react-router";
import { NewsArticleView } from "@/components/news-page";
import { TngoPlayer } from "@/components/tngo-player";
import { loadNewsArticles } from "@/lib/news-loader";
import { absoluteUrl, jsonLdScript, pageHead } from "@/lib/seo";
import { usePublishedContent } from "@/lib/use-published-content";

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
    const path = `/news/${article?.slug ?? ""}`;
    const head = pageHead(
      article?.seoTitle || `${article?.name ?? "News"} | Custom Nation`,
      article?.seoDescription || article?.description || "",
      path,
      {
        ...(image ? { image, imageAlt: article?.name } : {}),
        type: "article",
        lcp: article?.image?.startsWith("/") ? article.image : undefined,
        crumbs: [
          { name: "Home", path: "/" },
          { name: "News", path: "/news" },
          { name: article?.name ?? "Article", path },
        ],
      },
    );
    if (!article) return head;
    // Google's article markup. "<" is escaped so article text can never close the script tag.
    const jsonLd = jsonLdScript({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: article.name.slice(0, 110),
      description: article.seoDescription || article.description,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      mainEntityOfPage: `https://customnation.co.za/news/${article.slug}`,
      ...(image ? { image: [image] } : {}),
      author: { "@type": "Organization", name: "Custom Nation", url: "https://customnation.co.za" },
      publisher: {
        "@type": "Organization",
        name: "Custom Nation",
        url: "https://customnation.co.za",
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/images/custom-nation-logo.png"),
        },
      },
    });
    return {
      ...head,
      meta: head.meta.map((tag) => ("property" in tag && tag.property === "og:type" ? { ...tag, content: "article" } : tag)),
      scripts: [...(head.scripts ?? []), jsonLd],
    };
  },
  component: NewsArticle,
});

function NewsArticle() {
  const { article, others } = Route.useLoaderData();
  const { tngoVideos } = usePublishedContent();
  const articleVideos = (tngoVideos ?? []).filter((v) => Array.isArray(v.placements) && v.placements.includes(`news:${article.slug}`));
  const videoSlot = articleVideos.length
    ? articleVideos.map((video) => <TngoPlayer key={video.slug} video={video} storeVisible={false} />)
    : null;
  return <NewsArticleView article={article} others={others} videoSlot={videoSlot} />;
}

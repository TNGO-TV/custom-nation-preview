import { createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { articleDate, articleParagraphs } from "@/lib/news";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news_/$slug")({
  loader: ({ params, context }) => {
    const article = context.publishedContent?.articles.find((item) => item.slug === params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.article.seoTitle || `${loaderData?.article.name ?? "News"} | Custom Nation`,
      loaderData?.article.seoDescription || loaderData?.article.description || "",
      `/news/${loaderData?.article.slug ?? ""}`,
    ),
  component: NewsArticle,
});

function NewsArticle() {
  const { article } = Route.useLoaderData();
  return (
    <>
      <SiteHeader />
      <main id="main" className="news-article-page">
        <div className="wrap news-article">
          <div className="breadcrumb">
            <Link href="/news">News</Link>
            <span>/</span>
            {article.name}
          </div>
          <article>
            <div className="eyebrow">
              <span className="red-line" />
              {articleDate(article.publishedAt)}
            </div>
            <h1>{article.name}</h1>
            <p className="news-lead">{article.description}</p>
            {article.image ? (
              <figure className="news-article-photo">
                <img src={article.image} alt="" width={1400} height={875} />
              </figure>
            ) : null}
            {articleParagraphs(article).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </article>
          <NewsletterSignup />
          <Link className="text-link brand-back" href="/news">
            <ArrowLeft size={17} />
            All news
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

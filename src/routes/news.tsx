import { usePublishedContent } from "@/lib/use-published-content";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { articleDate } from "@/lib/news";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/news")({
  head: () =>
    pageHead(
      "News | Custom Nation",
      "Factory notes, SA–USA pipeline updates and published range news from Custom Nation.",
      "/news",
    ),
  component: NewsIndex,
});

function NewsIndex() {
  const { articles } = usePublishedContent();
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro
          number="News"
          title="From the desk."
          description="Everything published from Operations → News. Write it there, hit publish, it lands here."
        />
        <section className="wrap news-index">
          {articles.length ? (
            <ul className="news-index-list">
              {articles.map((article) => (
                <li key={article.slug}>
                  <Link href={`/news/${article.slug}`}>
                    {article.image ? (
                      <span className="news-index-photo">
                        <img src={article.image} alt="" width={640} height={400} loading="lazy" />
                      </span>
                    ) : null}
                    <span className="news-index-copy">
                      <small>{articleDate(article.publishedAt)}</small>
                      <h2>{article.name}</h2>
                      <p>{article.description}</p>
                      <span className="text-link">
                        Read <ArrowUpRight size={16} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>No articles are published yet.</p>
          )}
          <NewsletterSignup />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

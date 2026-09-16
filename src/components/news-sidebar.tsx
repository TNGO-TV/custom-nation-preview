import { usePublishedContent } from "@/lib/use-published-content";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { articleDate } from "@/lib/news";
import { NewsletterSignup } from "@/components/newsletter-signup";

export function NewsSidebar() {
  const { articles } = usePublishedContent();
  const shown = articles.slice(0, 3);
  const [featured, ...rest] = shown;
  const more = articles.length > 3;
  return (
    <aside className="news-desk" aria-labelledby="news-desk-title">
      <header className="news-desk-head">
        <div className="eyebrow">
          <span className="red-line" />
          From the desk
        </div>
        <h2 id="news-desk-title">Notes from the house.</h2>
      </header>
      {featured ? (
        <div className="news-desk-grid">
          <Link className="news-feature" href={`/news/${featured.slug}`}>
            {featured.image ? (
              <span className="news-feature-photo">
                <img src={featured.image} alt="" width={1200} height={750} loading="lazy" />
              </span>
            ) : null}
            <span className="news-feature-copy">
              <small>{articleDate(featured.publishedAt)}</small>
              <strong>{featured.name}</strong>
              <span>{featured.description}</span>
              <em>
                Read <ArrowUpRight size={16} />
              </em>
            </span>
          </Link>
          <ul className="news-desk-list">
            {rest.map((article) => (
              <li key={article.slug}>
                <Link href={`/news/${article.slug}`}>
                  <small>{articleDate(article.publishedAt)}</small>
                  <strong>{article.name}</strong>
                  <span>{article.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="news-empty">No articles published yet.</p>
      )}
      <div className="news-desk-foot">
        <Link className="text-link" href="/news">
          {more ? "All news" : "News"} <ArrowUpRight size={16} />
        </Link>
        <NewsletterSignup compact />
      </div>
    </aside>
  );
}

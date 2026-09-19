import { usePublishedContent } from "@/lib/use-published-content";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { HomeFrame } from "@/components/home-frame";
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
              <HomeFrame
                className="news-feature-photo"
                src={featured.image}
                alt=""
                width={1600}
                height={900}
              />
            ) : (
              <span className="home-frame news-feature-photo" />
            )}
            <span className="news-feature-shade" aria-hidden="true" />
            <span className="news-feature-copy">
              <small>{articleDate(featured.publishedAt)}</small>
              <strong>{featured.name}</strong>
              <span>{featured.description}</span>
            </span>
          </Link>
          <ul className="news-desk-list">
            {rest.map((article) => (
              <li key={article.slug}>
                <Link href={`/news/${article.slug}`}>
                  {article.image ? (
                    <HomeFrame
                      className="news-list-photo"
                      src={article.image}
                      alt=""
                      width={800}
                      height={500}
                    />
                  ) : (
                    <span className="home-frame news-list-photo" />
                  )}
                  <span className="news-list-copy">
                    <small>{articleDate(article.publishedAt)}</small>
                    <strong>{article.name}</strong>
                  </span>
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

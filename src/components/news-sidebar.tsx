import { usePublishedContent } from "@/lib/use-published-content";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { articleDate } from "@/lib/news";
import { NewsletterSignup } from "@/components/newsletter-signup";

export function NewsSidebar() {
  const { articles } = usePublishedContent();
  const latest = articles.slice(0, 4);
  return (
    <aside className="news-sidebar" aria-labelledby="news-sidebar-title">
      <div className="eyebrow">
        <span className="red-line" />
        NEWS
      </div>
      <h2 id="news-sidebar-title">FROM THE DESK.</h2>
      {latest.length ? (
        <ul>
          {latest.map((article) => (
            <li key={article.slug}>
              <Link href={`/news/${article.slug}`}>
                <small>{articleDate(article.publishedAt)}</small>
                <strong>{article.name}</strong>
                <span>{article.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No articles published yet. Staff add them in Operations → Content → News.</p>
      )}
      <Link className="text-link" href="/news">
        All news <ArrowUpRight size={16} />
      </Link>
      <NewsletterSignup compact />
    </aside>
  );
}

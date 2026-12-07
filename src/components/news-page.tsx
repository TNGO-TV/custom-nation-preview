import { ArrowLeft } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BarHeading, HouseNewsletter } from "@/components/house-blocks";
import type { ReactNode } from "react";
import { articleBlocks, articleDateCaps, inlineParts, type Article } from "@/lib/news";

/** Article text with its [label](url) links as real links. Outside links open in a new tab. */
function renderInline(text: string): ReactNode {
  return inlineParts(text).map((part, index) =>
    part.href ? (
      <a key={index} href={part.href} {...(part.href.startsWith("https://") && !part.href.startsWith("https://customnation.co.za") ? { target: "_blank", rel: "noopener" } : {})}>
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}

/* News — Figma "In the news" (346:585). Styles: src/styles/news-figma.css. */

function NewsPhoto({ article, width, height, eager }: { article: Article; width: number; height: number; eager?: boolean }) {
  return (
    <span className="cn-news-photo">
      {article.image ? (
        <img src={article.image} alt="" width={width} height={height} loading={eager ? "eager" : "lazy"} decoding="async" />
      ) : null}
    </span>
  );
}

export function NewsIndexView({ articles }: { articles: Article[] }) {
  const [lead, ...rest] = articles;
  const stacked = rest.slice(0, 3);
  const more = rest.slice(3);
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page cn-news">
        <section className="cn-news-band" aria-labelledby="news-heading">
          <h1 id="news-heading" className="hb-bar-heading cn-news-title">
            <span aria-hidden="true">|</span> In the news
          </h1>
          {lead ? (
            <div className="cn-news-feature">
              <Link className="cn-news-lead" href={`/news/${lead.slug}`}>
                <NewsPhoto article={lead} width={760} height={428} eager />
                <small>{articleDateCaps(lead.publishedAt)}</small>
                <h2>{lead.name}</h2>
                <p>{lead.description}</p>
              </Link>
              {stacked.length ? (
                <ul className="cn-news-stack">
                  {stacked.map((article) => (
                    <li key={article.slug}>
                      <Link href={`/news/${article.slug}`}>
                        <NewsPhoto article={article} width={200} height={134} />
                        <span>
                          <small>{articleDateCaps(article.publishedAt)}</small>
                          <h3>{article.name}</h3>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <div className="cn-news-empty">
              <p>Our first stories are on the way. Join the newsletter below and they’ll land in your inbox.</p>
            </div>
          )}
        </section>
        {more.length ? (
          <section className="cn-news-more" aria-labelledby="news-more-heading">
            <BarHeading id="news-more-heading">More news</BarHeading>
            <ul className="cn-news-grid">
              {more.map((article) => (
                <li key={article.slug}>
                  <Link href={`/news/${article.slug}`}>
                    <NewsPhoto article={article} width={410} height={256} />
                    <small>{articleDateCaps(article.publishedAt)}</small>
                    <h3>{article.name}</h3>
                    <p>{article.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

export function NewsArticleView({ article, others, videoSlot }: { article: Article; others: Article[]; videoSlot?: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page cn-news cn-news-article">
        <article>
          <header className="cn-article-head">
            <nav className="cn-article-crumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true"> / </span>
              <Link href="/news">News</Link>
              <span aria-hidden="true"> / </span>
              <span>{article.name}</span>
            </nav>
            <small>{articleDateCaps(article.publishedAt)}</small>
            <h1>{article.name}</h1>
            {article.description ? <p className="cn-article-lead">{article.description}</p> : null}
          </header>
          {article.image ? (
            <figure className="cn-article-hero">
              <img src={article.image} alt={article.name} width={1312} height={738} fetchPriority="high" decoding="async" />
            </figure>
          ) : null}
          <div className="cn-article-body">
            {articleBlocks(article.body).map((block, index) => {
              if (block.type === "h2")
                return (
                  <h2 key={index} className="hb-bar-heading">
                    <span aria-hidden="true">|</span> {block.text}
                  </h2>
                );
              if (block.type === "list")
                return (
                  <ul key={index}>
                    {block.items.map((item, i) => (
                      <li key={i}>{renderInline(item)}</li>
                    ))}
                  </ul>
                );
              if (block.type === "quote") return <blockquote key={index}>{renderInline(block.text)}</blockquote>;
              if (block.type === "photo")
                return (
                  <figure key={index} className="cn-article-photo">
                    <img src={block.src} alt={block.caption} loading="lazy" decoding="async" />
                    {block.caption ? <figcaption>{block.caption}</figcaption> : null}
                  </figure>
                );
              return <p key={index}>{renderInline(block.text)}</p>;
            })}
          </div>
          {videoSlot}
          <Link className="cn-article-back" href="/news">
            <ArrowLeft size={17} aria-hidden="true" />
            All news
          </Link>
          <Link className="cn-article-back" href="/brands">
            The brands
          </Link>
        </article>
        {others.length ? (
          <section className="cn-news-more" aria-labelledby="news-more-heading">
            <h2 id="news-more-heading" className="hb-bar-heading">
              <span aria-hidden="true">|</span> More news
            </h2>
            <ul className="cn-news-grid">
              {others.map((item) => (
                <li key={item.slug}>
                  <Link href={`/news/${item.slug}`}>
                    <span className="cn-news-photo">
                      {item.image ? <img src={item.image} alt="" width={410} height={256} loading="lazy" decoding="async" /> : null}
                    </span>
                    <small>{articleDateCaps(item.publishedAt)}</small>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

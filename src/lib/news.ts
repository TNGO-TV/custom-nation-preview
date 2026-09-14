import data from "./news-data.json";

export type Article = {
  slug: string;
  name: string;
  description: string;
  body: string;
  publishedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  image?: string;
};

export const articles = [...((data as { articles?: Article[] }).articles ?? [])].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt),
);

export function articleBySlug(slug: string) {
  return articles.find((item) => item.slug === slug);
}

export function articleParagraphs(article: Article) {
  return article.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function articleDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" }).format(
    new Date(`${value}T12:00:00+02:00`),
  );
}

import data from "./news-data.json";

export type Article = {
  slug: string;
  name: string;
  description: string;
  body: string;
  publishedAt: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  image?: string;
};

export const articles = [...((data as { articles?: Article[] }).articles ?? [])].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt),
);

/**
 * Placeholder homepage stories (news-data.json). Leave the stories in place.
 * Set this to false to show published articles only.
 */
export const SHOW_PLACEHOLDER_NEWS = true;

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

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "photo"; src: string; caption: string };

const PHOTO_LINE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

function safePhoto(src: string) {
  return /^\/images\/[A-Za-z0-9/_.-]+$/.test(src) && !src.includes("..") ? src : /^https:\/\/[^\s"'<>]+$/.test(src) ? src : "";
}

/**
 * Article body → blocks. Blank line between blocks. "## " subheading, "- " or "• " bullets,
 * "> " pull quote, and a line on its own like ![Caption](/images/uploads/….jpg) is a photo.
 */
export function articleBlocks(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  for (const chunk of body.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((line) => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    let paragraph: string[] = [];
    let list: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
      if (list.length) blocks.push({ type: "list", items: list });
      paragraph = [];
      list = [];
    };
    for (const line of lines) {
      const photo = line.match(PHOTO_LINE);
      if (photo) {
        flush();
        const src = safePhoto(photo[2]);
        if (src) blocks.push({ type: "photo", src, caption: photo[1].trim() === "Photo caption" ? "" : photo[1].trim() });
      } else if (/^#{2,3}\s+/.test(line)) {
        flush();
        blocks.push({ type: "h2", text: line.replace(/^#{2,3}\s+/, "") });
      } else if (/^>\s?/.test(line)) {
        flush();
        blocks.push({ type: "quote", text: line.replace(/^>\s?/, "") });
      } else if (/^[-•*]\s+/.test(line)) {
        if (paragraph.length) {
          blocks.push({ type: "p", text: paragraph.join(" ") });
          paragraph = [];
        }
        list.push(line.replace(/^[-•*]\s+/, ""));
      } else {
        if (list.length) {
          blocks.push({ type: "list", items: list });
          list = [];
        }
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
}

export type InlinePart = { text: string; href?: string };
const INLINE_LINK = /\[([^\]]+)\]\(((?:https:\/\/|\/)[^\s()<>"]+)\)/g;

/** Text with [label](https://… or /path) links → plain and link parts. Anything else stays text. */
export function inlineParts(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_LINK)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index) });
    const href = match[2];
    parts.push(href.startsWith("/") && (href.startsWith("//") || href.includes("..")) ? { text: match[1] } : { text: match[1], href });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.length ? parts : [{ text }];
}

/** Article text without link markup (for summaries and meta descriptions). */
export function plainText(text: string) {
  return inlineParts(text).map((part) => part.text).join("");
}

/** Short date in the Figma style: 16 SEPTEMBER 2026. */
export function articleDateCaps(value: string) {
  return articleDate(value).toUpperCase();
}

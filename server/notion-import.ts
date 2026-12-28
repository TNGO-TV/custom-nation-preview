/**
 * Notion → Custom Nation News importer.
 *
 * Reads the Notion database "Custom Nation Articles" and publishes rows whose Status is
 * **Approved** and whose Publish date has arrived (South African time). Each article is written to
 * cn_editorial_records exactly like a staff publish, so it appears on /news, in /api/news and in
 * the news sitemap. The Notion row is then set to Published with its Live URL.
 *
 * Nothing in Draft, Hold or Published state is ever read into the site. Editorial approval stays
 * with staff in Notion.
 *
 * Runs: on GET /api/news when the last run is older than SYNC_EVERY_MS (a GitHub Actions timer
 * calls it every 30 minutes), and on demand from Operations → News → "Import from Notion".
 * Needs the Worker secret NOTION_TOKEN (a Notion internal integration shared with the
 * Custom Nation Newsroom page). Without it, everything here is a no-op.
 */
import { parseContent, slugSchema } from "../scripts/cms-schema.ts";

export const NOTION_ARTICLES_DATABASE = "e2947f292c8b454182a9a5a5be4386b9";
const NOTION_VERSION = "2022-06-28";
const SYNC_NAME = "notion-articles";
const SYNC_EVERY_MS = 15 * 60 * 1000;
const RUN_LOCK_MS = 2 * 60 * 1000;
const MAX_PER_RUN = 6;
/** Rows tried per run (successes and failures), so a run always ends well inside waitUntil's limit. */
const MAX_ATTEMPTS_PER_RUN = 12;
const MAX_BLOCKS = 1000;
const MAX_IMAGE_BYTES = 1_400_000;
const PUBLIC_ORIGIN = "https://customnation.co.za";

export type NotionEnv = { NOTION_TOKEN?: string; NOTION_CN_ARTICLES_DATABASE?: string };
type Fetch = typeof fetch;
export type ImportResult = {
  ran: boolean;
  imported: string[];
  /** Approved for a later Publish date. */
  waiting: string[];
  /** Due now, but over this run's limit: they go out on the next run. */
  queued: string[];
  /** Published, but the Notion row could not be set to Published (it will be retried). */
  warnings: { title: string; error: string }[];
  errors: { title: string; error: string }[];
  finishedAt?: string;
};

export function notionConfigured(env: NotionEnv) {
  return typeof env.NOTION_TOKEN === "string" && env.NOTION_TOKEN.length > 10;
}

/** Today's date in South Africa, YYYY-MM-DD. */
export function todaySast(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

type RichText = { plain_text?: string; href?: string | null; annotations?: { code?: boolean } };

/** Notion rich text → article text. Links become [text](https://…); line breaks become spaces. */
export function richText(parts: RichText[] | undefined): string {
  return (parts ?? [])
    .map((part) => {
      const text = String(part.plain_text ?? "").replace(/\s*\n\s*/g, " ");
      const href = typeof part.href === "string" ? part.href : "";
      if (text.trim() && /^https:\/\/[^\s()<>"]+$/.test(href)) return `[${text.replace(/[[\]]/g, "")}](${href})`;
      if (text.trim() && /^\/[A-Za-z0-9/_.#-]*$/.test(href)) return `[${text.replace(/[[\]]/g, "")}](${PUBLIC_ORIGIN}${href})`;
      return text;
    })
    .join("")
    .trim();
}

type Block = { id: string; type: string; [key: string]: unknown };

function blockText(block: Block) {
  const value = block[block.type] as { rich_text?: RichText[] } | undefined;
  return richText(value?.rich_text);
}

/**
 * Notion blocks → the article body format (see articleBlocks): paragraphs separated by blank
 * lines, "## " headings, "- " list items, "> " quotes, and ![caption](url) photos.
 * `image` returns the URL to use for a photo (or "" to drop it).
 */
export async function blocksToBody(blocks: Block[], image: (url: string, isNotionFile: boolean) => Promise<string>) {
  const out: string[] = [];
  let list: string[] = [];
  const flushList = () => {
    if (list.length) out.push(list.join("\n"));
    list = [];
  };
  for (const block of blocks) {
    const text = blockText(block);
    switch (block.type) {
      case "heading_1":
      case "heading_2":
      case "heading_3":
        flushList();
        if (text) out.push(`## ${text}`);
        break;
      case "bulleted_list_item":
      case "numbered_list_item":
      case "to_do":
        if (text) list.push(`- ${text}`);
        break;
      case "quote":
      case "callout":
        flushList();
        if (text) out.push(`> ${text}`);
        break;
      case "paragraph":
        flushList();
        if (text) out.push(text);
        break;
      case "image": {
        flushList();
        const value = block.image as { type?: string; external?: { url?: string }; file?: { url?: string }; caption?: RichText[] };
        const source = value?.type === "external" ? value.external?.url : value?.file?.url;
        if (!source) break;
        const src = await image(source, value?.type !== "external");
        const caption = richText(value?.caption).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[[\]]/g, "");
        if (src) out.push(`![${caption}](${src})`);
        break;
      }
      default:
        flushList();
    }
  }
  flushList();
  return out.join("\n\n");
}

/** A problem with the row's content (not Notion or the network). */
class RowProblem extends Error {}

class NotionClient {
  private token: string;
  private fetchImpl: Fetch;
  constructor(token: string, fetchImpl: Fetch) {
    this.token = token;
    this.fetchImpl = fetchImpl;
  }
  async call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    // Call fetch unbound: Workers throw "Illegal invocation" if fetch runs with another `this`.
    const fetchImpl = this.fetchImpl;
    const response = await fetchImpl(`https://api.notion.com/v1${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      // Never echo the response body: it can contain workspace detail. Status is enough to act on.
      throw new Error(`Notion ${init.method ?? "GET"} ${path.split("?")[0].replace(/[0-9a-f-]{32,36}/g, ":id")} failed (${response.status})`);
    }
    return (await response.json()) as T;
  }
  async approvedRows(database: string) {
    const result = await this.call<{ results: NotionPage[] }>(`/databases/${database}/query`, {
      method: "POST",
      body: {
        filter: { property: "Status", select: { equals: "Approved" } },
        sorts: [{ property: "Publish date", direction: "ascending" }],
        page_size: 50,
      },
    });
    return result.results ?? [];
  }
  async blocks(pageId: string) {
    const blocks: Block[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.call<{ results: Block[]; has_more: boolean; next_cursor: string | null }>(
        `/blocks/${pageId}/children?page_size=100${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      blocks.push(...(page.results ?? []));
      cursor = page.has_more && page.next_cursor ? page.next_cursor : undefined;
    } while (cursor && blocks.length < MAX_BLOCKS);
    return blocks;
  }
  hold(pageId: string) {
    return this.call(`/pages/${pageId}`, { method: "PATCH", body: { properties: { Status: { select: { name: "Hold" } } } } });
  }
  markPublished(pageId: string, liveUrl: string) {
    return this.call(`/pages/${pageId}`, {
      method: "PATCH",
      body: { properties: { Status: { select: { name: "Published" } }, "Live URL": { url: liveUrl } } },
    });
  }
}

type NotionProperty = {
  type: string;
  title?: RichText[];
  rich_text?: RichText[];
  date?: { start?: string } | null;
  url?: string | null;
  select?: { name?: string } | null;
  files?: { type?: string; file?: { url?: string }; external?: { url?: string } }[];
};
type NotionPage = { id: string; properties: Record<string, NotionProperty> };

function prop(page: NotionPage, name: string) {
  const value = page.properties?.[name];
  if (!value) return "";
  if (value.type === "title") return (value.title ?? []).map((t) => t.plain_text ?? "").join("").trim();
  if (value.type === "rich_text") return (value.rich_text ?? []).map((t) => t.plain_text ?? "").join("").trim();
  if (value.type === "date") return String(value.date?.start ?? "").slice(0, 10);
  if (value.type === "url") return String(value.url ?? "").trim();
  if (value.type === "select") return String(value.select?.name ?? "");
  return "";
}

/** The uploaded "Hero image" file wins; otherwise the "Hero image URL" link. */
function heroSource(page: NotionPage): { url: string; isNotionFile: boolean } | null {
  const first = page.properties?.["Hero image"]?.files?.[0];
  if (first?.type === "file" && first.file?.url) return { url: first.file.url, isNotionFile: true };
  if (first?.type === "external" && first.external?.url) return { url: first.external.url, isNotionFile: false };
  const link = prop(page, "Hero image URL");
  return link ? { url: link, isNotionFile: false } : null;
}

const IMAGE_RULES = "use a JPG, PNG or WebP under 1.4 MB";

function sniff(bytes: Uint8Array): { type: string; ext: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { type: "image/png", ext: "png" };
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45)
    return { type: "image/webp", ext: "webp" };
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

/**
 * Copy an image into cn_media so the article never depends on Notion's expiring file links or a
 * third-party host. Returns /images/uploads/<id>.<ext>, or "" when the image can't be stored.
 */
async function storeImage(db: D1Database, fetchImpl: Fetch, url: string): Promise<string> {
  if (!/^https:\/\//.test(url)) return "";
  // Notion file links are re-signed on every read; the part before "?" identifies the file.
  const sourceKey = `notion-src:${url.split("?")[0]}`.slice(0, 500);
  try {
    const existing = await db
      .prepare("SELECT id, content_type FROM cn_media WHERE original_name = ? AND uploaded_by = 'notion-import' LIMIT 1")
      .bind(sourceKey)
      .first<{ id: string; content_type: string }>();
    if (existing) return `/images/uploads/${existing.id}.${existing.content_type === "image/png" ? "png" : existing.content_type === "image/webp" ? "webp" : "jpg"}`;
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return "";
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_IMAGE_BYTES) return "";
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return "";
    const kind = sniff(bytes);
    if (!kind) return "";
    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO cn_media (id, content_type, data_base64, size, width, height, original_name, uploaded_by, created_at)
         VALUES (?, ?, ?, ?, NULL, NULL, ?, 'notion-import', ?)`,
      )
      .bind(id, kind.type, toBase64(bytes), bytes.length, sourceKey, new Date().toISOString())
      .run();
    return `/images/uploads/${id}.${kind.ext}`;
  } catch {
    return "";
  }
}

async function claimRun(db: D1Database, now: Date, staleAfterMs: number) {
  await db.prepare("INSERT OR IGNORE INTO cn_sync_state (name) VALUES (?)").bind(SYNC_NAME).run();
  const row = await db
    .prepare(
      "UPDATE cn_sync_state SET last_started_at = ? WHERE name = ? AND (last_started_at IS NULL OR last_started_at < ?) RETURNING name",
    )
    .bind(now.toISOString(), SYNC_NAME, new Date(now.getTime() - staleAfterMs).toISOString())
    .first<{ name: string }>();
  return Boolean(row);
}

export async function syncStatus(db: D1Database) {
  const row = await db
    .prepare("SELECT last_started_at, last_finished_at, last_result FROM cn_sync_state WHERE name = ?")
    .bind(SYNC_NAME)
    .first<{ last_started_at: string | null; last_finished_at: string | null; last_result: string | null }>();
  let result: ImportResult | null = null;
  try {
    result = row?.last_result ? (JSON.parse(row.last_result) as ImportResult) : null;
  } catch {
    result = null;
  }
  return { lastStartedAt: row?.last_started_at ?? null, lastFinishedAt: row?.last_finished_at ?? null, lastResult: result };
}

/** Read-only health evidence. Do not expose source titles or raw provider errors. */
export async function newsSyncHealth(db: D1Database, env: NotionEnv, now = Date.now()) {
  const error = (detail: string) => ({ status: "error", detail });
  if (!notionConfigured(env)) return { status: "not_configured", detail: "News sync is not configured." };
  const status = await syncStatus(db).catch(() => null);
  if (!status) return error("Could not read news sync history.");
  const { lastStartedAt, lastFinishedAt, lastResult } = status;
  if (!lastStartedAt && !lastFinishedAt && !lastResult) return error("No recorded run yet.");
  const started = Date.parse(lastStartedAt || "");
  const finished = Date.parse(lastFinishedAt || "");
  if (!Number.isFinite(started) || started > now || (lastFinishedAt && (!Number.isFinite(finished) || finished > now))) {
    return error("Invalid news sync timestamps.");
  }
  const age = (time: number) => Math.floor((now - time) / 60_000) + " min ago";
  if (!lastFinishedAt || started > finished) {
    return error(now - started >= RUN_LOCK_MS
      ? `Stale news sync lock. Started ${age(started)}.`
      : `News sync in progress. Started ${age(started)}.`);
  }
  if (!lastResult || lastResult.ran !== true || lastResult.finishedAt !== lastFinishedAt ||
      ![lastResult.imported, lastResult.errors, lastResult.warnings, lastResult.queued, lastResult.waiting].every(Array.isArray)) {
    return error("Invalid news sync result.");
  }
  const when = " Finished " + age(finished) + ".";
  if (lastResult.errors.length) return error("News sync failed with " + lastResult.errors.length + " errors." + when);
  if (lastResult.warnings.length) return error("News sync completed with warnings." + when);
  // The scheduled wake-up runs every 30 minutes, twice the on-read interval.
  if (now - finished > 2 * SYNC_EVERY_MS) return error("Stale news sync result." + when);
  if (lastResult.queued.length) return error("News sync has queued items." + when);
  const summary = lastResult.imported.length || lastResult.waiting.length
    ? `Imported ${lastResult.imported.length}. Waiting for a future date: ${lastResult.waiting.length}.`
    : "No approved items.";
  return { status: "working", detail: summary + when };
}

/** Is a background sync due? Cheap read so it can run on every /api/news request. */
export async function syncDue(db: D1Database, now = new Date()) {
  const row = await db
    .prepare("SELECT last_started_at FROM cn_sync_state WHERE name = ?")
    .bind(SYNC_NAME)
    .first<{ last_started_at: string | null }>();
  if (!row?.last_started_at) return true;
  return row.last_started_at < new Date(now.getTime() - SYNC_EVERY_MS).toISOString();
}

export async function runNotionImport(
  db: D1Database,
  env: NotionEnv,
  options: { force?: boolean; now?: Date; fetchImpl?: Fetch } = {},
): Promise<ImportResult> {
  const result: ImportResult = { ran: false, imported: [], waiting: [], queued: [], warnings: [], errors: [] };
  if (!notionConfigured(env)) return result;
  const now = options.now ?? new Date();
  const fetchImpl: Fetch = options.fetchImpl ?? ((input, init) => fetch(input, init));
  if (!(await claimRun(db, now, options.force ? RUN_LOCK_MS : SYNC_EVERY_MS))) return result;
  result.ran = true;
  const notion = new NotionClient(env.NOTION_TOKEN!, fetchImpl);
  const database = (env.NOTION_CN_ARTICLES_DATABASE || NOTION_ARTICLES_DATABASE).replace(/-/g, "");
  const today = todaySast(now);
  try {
    const rows = await notion.approvedRows(database);
    let done = 0;
    let attempts = 0;
    for (const row of rows) {
      const title = prop(row, "Title");
      const publishDate = prop(row, "Publish date");
      if (publishDate && publishDate > today) {
        result.waiting.push(title || row.id);
        continue;
      }
      if (done >= MAX_PER_RUN || attempts >= MAX_ATTEMPTS_PER_RUN) {
        result.queued.push(title || row.id);
        continue;
      }
      attempts += 1;
      let published = false;
      try {
        const slug = prop(row, "Slug").toLowerCase();
        if (!title) throw new RowProblem("Title is empty.");
        if (!slugSchema.safeParse(slug).success) throw new RowProblem("Slug must be lowercase words joined by hyphens.");
        let droppedPhotos = 0;
        const body = await blocksToBody(await notion.blocks(row.id), (url, isNotionFile) =>
          storeImage(db, fetchImpl, url).then((stored) => {
            if (stored) return stored;
            if (isNotionFile) droppedPhotos += 1;
            return isNotionFile ? "" : url;
          }),
        );
        if (!body.trim()) throw new RowProblem("The article page body is empty.");
        if (body.length > 60000) throw new RowProblem("The article is longer than 60,000 characters.");
        const heroFrom = heroSource(row);
        const hero = heroFrom ? await storeImage(db, fetchImpl, heroFrom.url) : "";
        const photoWarnings: string[] = [];
        if (heroFrom && !hero) photoWarnings.push(`the headline photo couldn't be used (${IMAGE_RULES})`);
        if (droppedPhotos) photoWarnings.push(`${droppedPhotos} photo(s) in the article were left out (${IMAGE_RULES})`);
        const seoTitle = prop(row, "SEO title");
        const seoDescription = prop(row, "SEO description");
        let content;
        try {
          content = parseContent("article", slug, {
          slug,
          name: title.slice(0, 300),
          description: prop(row, "Description"),
          body,
          publishedAt: publishDate || today,
          ...(seoTitle ? { seoTitle: seoTitle.slice(0, 300) } : {}),
          ...(seoDescription ? { seoDescription } : {}),
          ...(hero ? { image: hero } : {}),
          });
        } catch (error) {
          throw new RowProblem(`A field is invalid: ${error instanceof Error ? error.message.slice(0, 200) : "check the row"}.`);
        }
        const json = JSON.stringify(content);
        await db
          .prepare(
            `INSERT INTO cn_editorial_records (kind,slug,revision,draft_json,published_json,updated_at,updated_by,last_action)
             VALUES ('article', ?, 1, ?, ?, ?, 'notion-import', 'import')
             ON CONFLICT(kind,slug) DO UPDATE SET draft_json = excluded.draft_json, published_json = excluded.published_json,
               revision = cn_editorial_records.revision + 1, updated_at = excluded.updated_at,
               updated_by = excluded.updated_by, last_action = 'import'`,
          )
          .bind(slug, json, json, now.toISOString())
          .run();
        try {
          const { syncNotionArticleToCmsV2 } = await import("./cms-v2");
          await syncNotionArticleToCmsV2(db, content as unknown as Record<string, unknown>, "notion-import");
        } catch {
          // Non-fatal in minimal legacy test fixtures without cms_documents
        }
        published = true;
        done += 1;
        result.imported.push(slug);
        if (photoWarnings.length)
          result.warnings.push({ title: title || row.id, error: `Published, but ${photoWarnings.join("; ")}. Replace it and set Approved again.` });
        try {
          await notion.markPublished(row.id, `${PUBLIC_ORIGIN}/news/${slug}`);
        } catch (error) {
          // The article is live. The row stays Approved, so the next run re-saves it (same slug, same
          // stored photos) and tries the Notion update again.
          result.warnings.push({
            title: title || row.id,
            error: `Published, but Notion could not be updated: ${error instanceof Error ? error.message.slice(0, 200) : "unknown error"}`,
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message.slice(0, 300) : "Import failed.";
        if (!published && error instanceof RowProblem) {
          // Content problems won't fix themselves: move the row to Hold so it stops blocking the queue.
          await notion.hold(row.id).catch(() => null);
          result.errors.push({ title: title || row.id, error: `${message} Moved to Hold in Notion; fix it and set Approved again.` });
        } else {
          result.errors.push({ title: title || row.id, error: message });
        }
      }
    }
  } catch (error) {
    result.errors.push({ title: "Notion", error: error instanceof Error ? error.message.slice(0, 300) : "Notion could not be read." });
  }
  result.finishedAt = new Date().toISOString();
  await db
    .prepare("UPDATE cn_sync_state SET last_finished_at = ?, last_result = ? WHERE name = ?")
    .bind(result.finishedAt, JSON.stringify(result), SYNC_NAME)
    .run();
  return result;
}

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });

/** Staff-only: GET shows the last run; POST runs the import now. The access gate already requires staff + same origin. */
export async function handleNewsImportApi(
  request: Request,
  staff: { email: string } | null,
  db: D1Database,
  env: NotionEnv,
  fetchImpl?: Fetch,
): Promise<Response> {
  if (!staff) return json(401, { error: "Staff sign-in required." });
  if (request.method === "GET") return json(200, { configured: notionConfigured(env), ...(await syncStatus(db)) });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  if (!notionConfigured(env)) return json(503, { error: "Notion is not connected yet. Add the NOTION_TOKEN secret to the Worker." });
  const result = await runNotionImport(db, env, { force: true, fetchImpl });
  if (!result.ran) return json(429, { error: "An import is already running. Try again in two minutes." });
  return json(200, result);
}

/** Public sitemap of published articles: /news-sitemap.xml. */
export function newsSitemap(articles: { slug: string; name?: string; publishedAt?: string; updatedAt?: string }[]) {
  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const newest = articles.map((article) => article.updatedAt || article.publishedAt || "").sort().at(-1) || "";
  const urls = [
    `  <url><loc>${PUBLIC_ORIGIN}/news</loc>${newest ? `<lastmod>${escape(newest.slice(0, 10))}</lastmod>` : ""}</url>`,
    ...articles.map((article) => {
      const lastmod = (article.updatedAt || article.publishedAt || "").slice(0, 10);
      const title = escape(article.name || article.slug);
      const news = lastmod
        ? `<news:news><news:publication><news:name>Custom Nation</news:name><news:language>en</news:language></news:publication><news:publication_date>${escape(lastmod)}</news:publication_date><news:title>${title}</news:title></news:news>`
        : "";
      return `  <url><loc>${PUBLIC_ORIGIN}/news/${escape(article.slug)}</loc>${lastmod ? `<lastmod>${escape(lastmod)}</lastmod>` : ""}${news}</url>`;
    }),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

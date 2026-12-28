import { readBoundedText } from "./bounded-text.ts";
/**
 * Custom Nation CMS v2 Engine (D1-backed).
 *
 * Covers every public content surface:
 *   homepage, brand (all 9), go-custom, special, hotspot-banner, news, usa, page (about/contact/terms/privacy), tngo-video
 *
 * Enforces owner rules on every save/publish:
 * - Rejects banned copy (Price on request, by hand, Makers, Grayboe Eagle, VAT/duty/FX build-ups).
 * - Rejects product-tagged photos in hero slots.
 * - Tracks image usage in `cms_media_usage` and returns warnings for cross-page image reuse or
 *   white-background product photos placed on cream/off-white panels.
 * - Promotes scheduled articles when `scheduled_at <= now` (Cron Trigger + Publish/Schedule actions; never on public reads).
 * - Never permanently deletes records (archive/restore only).
 */
import { checkBannedCopyDeep } from "../src/lib/banned-copy.ts";
import { CMS_KINDS, type CmsDocumentKind, type CmsDocumentRecord, type TngoVideoDoc } from "../src/lib/cms-v2-types.ts";
import type { StaffActor } from "./operations-store.ts";

class CmsV2Error extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "CmsV2Error";
    this.status = status;
  }
}

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UPLOAD_ID_RE = /^\/images\/uploads\/([0-9a-f-]{36})\.(?:jpg|png|webp)$/i;

function docId(kind: CmsDocumentKind, slug: string): string {
  return `${kind}:${slug}`;
}

function rowToDoc(row: Record<string, unknown>): CmsDocumentRecord {
  return {
    id: String(row.id),
    kind: String(row.kind) as CmsDocumentKind,
    slug: String(row.slug),
    title: String(row.title || row.slug),
    status: String(row.status) as CmsDocumentRecord["status"],
    draft: JSON.parse(String(row.draft_json || "{}")),
    published: row.published_json ? JSON.parse(String(row.published_json)) : null,
    scheduledAt: row.scheduled_at ? String(row.scheduled_at) : null,
    source: (String(row.source || "cms") as CmsDocumentRecord["source"]),
    cmsEdited: Boolean(row.cms_edited),
    revision: Number(row.revision || 1),
    publishedRevision: row.published_revision !== null && row.published_revision !== undefined ? Number(row.published_revision) : null,
    updatedAt: String(row.updated_at || ""),
    updatedBy: String(row.updated_by || ""),
    publishedAt: row.published_at ? String(row.published_at) : null,
    archivedAt: row.archived_at ? String(row.archived_at) : null,
  };
}

/** Walk a CMS JSON document and extract { src, slot } image references for usage tracking & guardrails. */
function collectImages(value: unknown, keyPath = ""): Array<{ src: string; slot: string }> {
  const out: Array<{ src: string; slot: string }> = [];
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\/images\//.test(trimmed) || /^https:\/\/.+\.(?:jpg|jpeg|png|webp)(?:\?|$)/i.test(trimmed)) {
      const slot = /hero/i.test(keyPath)
        ? "hero"
        : /poster/i.test(keyPath)
          ? "poster"
          : /slide|gallery|image/i.test(keyPath)
            ? "slider"
            : "general";
      out.push({ src: trimmed, slot });
    }
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => out.push(...collectImages(v, `${keyPath}[${i}]`)));
    return out;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out.push(...collectImages(v, keyPath ? `${keyPath}.${k}` : k));
    }
  }
  return out;
}

/** Validate owner guardrails (hard errors throw 400; soft issues return warnings[]). */
async function validateAndIndexMedia(
  db: D1Database,
  kind: CmsDocumentKind,
  slug: string,
  content: Record<string, unknown>,
  index = true,
): Promise<string[]> {
  const scope = kind === "usa" ? "usa" : "cms";
  // Legal /terms & /privacy contain statutory wording (e.g. taxes, SAPS) — exempt legal markdown from product-copy bans except Grayboe Eagle.
  if (kind === "page" && (slug === "terms" || slug === "privacy")) {
    if (/\bgrayboe\s+eagle\b/i.test(JSON.stringify(content))) {
      throw new CmsV2Error(400, "The Grayboe Eagle stock must never appear anywhere on the site.");
    }
  } else {
    const violations = checkBannedCopyDeep(content, scope);
    if (violations.length) {
      throw new CmsV2Error(400, violations[0]);
    }
  }

  const images = collectImages(content);
  const warnings: string[] = [];
  const entityId = docId(kind, slug);

  for (const img of images) {
    // Check media metadata in cn_media if it's a CMS upload
    const match = img.src.match(UPLOAD_ID_RE);
    if (match) {
      const meta = await db
        .prepare("SELECT category, has_white_bg FROM cn_media WHERE id = ?")
        .bind(match[1])
        .first<{ category: string; has_white_bg: number }>();
      if (meta) {
        if (img.slot === "hero" && meta.category === "product") {
          throw new CmsV2Error(400, "Product photos cannot be used as page heroes. Choose a field or lifestyle photo.");
        }
        if (Number(meta.has_white_bg) === 1 && img.slot !== "hero") {
          warnings.push(`Image ${img.src} appears to have a white background — check contrast against off-white/cream panels.`);
        }
      }
    }
    // Check cross-page reuse
    const otherUse = await db
      .prepare("SELECT entity_id FROM cms_media_usage WHERE media_src = ? AND entity_id != ? LIMIT 1")
      .bind(img.src, entityId)
      .first<{ entity_id: string }>();
    if (otherUse) {
      warnings.push(`Photo ${img.src} is already used on another page (${otherUse.entity_id}). Owner rule: avoid reusing a photo across two pages.`);
    }
  }

  if (!index) return [...new Set(warnings)];
  // Refresh cms_media_usage index for this document
  const now = new Date().toISOString();
  await db.prepare("DELETE FROM cms_media_usage WHERE entity_type = 'cms' AND entity_id = ?").bind(entityId).run();
  for (const img of images) {
    await db
      .prepare(
        `INSERT OR REPLACE INTO cms_media_usage (media_src, entity_type, entity_id, slot, updated_at)
         VALUES (?, 'cms', ?, ?, ?)`,
      )
      .bind(img.src, entityId, img.slot, now)
      .run();
  }

  return [...new Set(warnings)];
}

/** Auto-promote any scheduled CMS document whose scheduled_at <= now. */
export async function promoteDueScheduledDocuments(db: D1Database, nowIso = new Date().toISOString()): Promise<number> {
  const due = (
    await db
      .prepare(
        `SELECT id, draft_json, revision FROM cms_documents
         WHERE status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= ? AND archived_at IS NULL`,
      )
      .bind(nowIso)
      .all<{ id: string; draft_json: string; revision: number }>()
  ).results ?? [];

  for (const row of due) {
    await db
      .prepare(
        `UPDATE cms_documents
         SET status = 'published', published_json = draft_json, published_revision = revision,
             published_at = COALESCE(published_at, ?), updated_at = ?
         WHERE id = ?`,
      )
      .bind(nowIso, nowIso, row.id)
      .run();
    await db
      .prepare(
        `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
         VALUES (?, ?, ?, 'publish', ?, 'scheduler@customnation.co.za', 'Scheduler', 'Auto-published on schedule', ?)`,
      )
      .bind(crypto.randomUUID(), row.id, row.revision, row.draft_json, nowIso)
      .run();
  }
  return due.length;
}

/**
 * Carry over legacy `cn_editorial_records` (articles + hotspot banners) into `cms_documents` (INSERT OR IGNORE).
 * Deliberate step only: `scripts/apply-d1-schema.mjs` (deploy) and the cron backstop when the schema is upgraded.
 */
export async function carryOverLegacyEditorial(db: D1Database): Promise<void> {
  try {
    const legacy = (
      await db
        .prepare("SELECT kind, slug, draft_json, published_json, updated_at, updated_by FROM cn_editorial_records WHERE kind IN ('article', 'hotspot-banner')")
        .all<{ kind: string; slug: string; draft_json: string; published_json: string | null; updated_at: string; updated_by: string }>()
    ).results ?? [];
    for (const row of legacy) {
      const mappedKind: CmsDocumentKind = row.kind === "article" ? "news" : "hotspot-banner";
      const id = docId(mappedKind, row.slug);
      const parsed = JSON.parse(row.draft_json || "{}") as { name?: string; title?: string };
      const title = String(parsed.name || parsed.title || row.slug);
      const status = row.published_json ? "published" : "draft";
      await db
        .prepare(
          `INSERT OR IGNORE INTO cms_documents (
             id, kind, slug, title, status, draft_json, published_json, source, cms_edited,
             revision, published_revision, updated_at, updated_by, published_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 'seed', 0, 1, ?, ?, ?, ?)`,
        )
        .bind(id, mappedKind, row.slug, title, status, row.draft_json, row.published_json, row.published_json ? 1 : null, row.updated_at, row.updated_by, row.published_json ? row.updated_at : null)
        .run();
    }
  } catch {
    // Legacy table absent in clean test DBs
  }
}

/** Rewired Notion importer writer: writes to `cms_documents` & `cms_revisions`, skipping any article manually edited in CMS (`cms_edited = 1`). */
export async function syncNotionArticleToCmsV2(
  db: D1Database,
  article: Record<string, unknown>,
  actor = "notion-sync@customnation.co.za",
): Promise<{ action: "imported" | "updated" | "skipped_cms_edited"; id: string }> {
  const slug = String(article.slug || "").trim().toLowerCase();
  if (!SLUG_RE.test(slug)) throw new CmsV2Error(400, "Invalid article slug from Notion.");
  const id = docId("news", slug);
  const now = new Date().toISOString();
  const existing = await db
    .prepare("SELECT revision, cms_edited FROM cms_documents WHERE id = ?")
    .bind(id)
    .first<{ revision: number; cms_edited: number }>();

  if (existing && Number(existing.cms_edited) === 1) {
    return { action: "skipped_cms_edited", id };
  }

  const payload = JSON.stringify({ ...article, slug });
  const title = String(article.name || article.title || slug);
  const nextRev = existing ? Number(existing.revision) + 1 : 1;

  if (existing) {
    await db
      .prepare(
        `UPDATE cms_documents
         SET title = ?, status = 'published', draft_json = ?, published_json = ?, revision = ?,
             published_revision = ?, updated_at = ?, updated_by = ?, published_at = COALESCE(published_at, ?)
         WHERE id = ?`,
      )
      .bind(title, payload, payload, nextRev, nextRev, now, actor, now, id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO cms_documents (
           id, kind, slug, title, status, draft_json, published_json, source, cms_edited,
           revision, published_revision, updated_at, updated_by, published_at
         ) VALUES (?, 'news', ?, ?, 'published', ?, ?, 'notion', 0, 1, 1, ?, ?, ?)`,
      )
      .bind(id, slug, title, payload, payload, now, actor, now)
      .run();
  }

  await db
    .prepare(
      `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
       VALUES (?, ?, ?, 'import', ?, ?, 'Notion Sync', 'Imported from Notion', ?)`,
    )
    .bind(crypto.randomUUID(), id, nextRev, payload, actor, now)
    .run();

  return { action: existing ? "updated" : "imported", id };
}

export type PublishedCmsBundle = {
  homepage: Record<string, unknown> | null;
  usa: Record<string, unknown> | null;
  brands: Record<string, Record<string, unknown>>;
  goCustom: Record<string, Record<string, unknown>>;
  specials: Array<Record<string, unknown>>;
  hotspotBanners: Array<Record<string, unknown>>;
  news: Array<Record<string, unknown>>;
  pages: Record<string, Record<string, unknown>>;
  tngoVideos: TngoVideoDoc[];
};

/**
 * Load all published CMS v2 content (or drafts when staff `?preview=1` is active).
 *
 * Runs on every public page load, so it is ONE read-only SELECT: no schema work, no legacy carry-over and
 * no scheduled promotion here. Scheduled documents are promoted by the Cron Trigger
 * (`server/plugins/scheduled.ts`) and by the Publish/Schedule actions below.
 */
export async function loadPublishedCmsBundle(
  db: D1Database,
  options: { previewDrafts?: boolean } = {},
): Promise<PublishedCmsBundle> {
  let rows: Array<{ kind: string; slug: string; draft_json?: string; published_json: string | null }> = [];
  try {
    rows = (
      await db
        .prepare(
          options.previewDrafts
            ? "SELECT kind, slug, draft_json, published_json, status FROM cms_documents WHERE archived_at IS NULL"
            : "SELECT kind, slug, published_json, status FROM cms_documents WHERE status = 'published' AND published_json IS NOT NULL AND archived_at IS NULL",
        )
        .all<{ kind: string; slug: string; draft_json?: string; published_json: string | null }>()
    ).results ?? [];
  } catch (error) {
    // Schema not applied yet (fresh environment): serve the built-in content instead of failing the page.
    if (!/no such table/i.test(String((error as Error)?.message ?? error))) throw error;
  }

  const bundle: PublishedCmsBundle = {
    homepage: null,
    usa: null,
    brands: {},
    goCustom: {},
    specials: [],
    hotspotBanners: [],
    news: [],
    pages: {},
    tngoVideos: [],
  };

  for (const row of rows) {
    const raw = options.previewDrafts ? row.draft_json || row.published_json : row.published_json;
    if (!raw) continue;
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    switch (row.kind as CmsDocumentKind) {
      case "homepage":
        bundle.homepage = parsed;
        break;
      case "usa":
        bundle.usa = parsed;
        break;
      case "brand":
        bundle.brands[row.slug] = { ...parsed, slug: row.slug };
        break;
      case "go-custom":
        bundle.goCustom[row.slug] = { ...parsed, slug: row.slug };
        break;
      case "special":
        bundle.specials.push({ ...parsed, slug: row.slug });
        break;
      case "hotspot-banner":
        bundle.hotspotBanners.push({ ...parsed, slug: row.slug });
        break;
      case "news":
        bundle.news.push({ ...parsed, slug: row.slug });
        break;
      case "page":
        bundle.pages[row.slug] = { ...parsed, slug: row.slug };
        break;
      case "tngo-video":
        bundle.tngoVideos.push({ ...(parsed as unknown as TngoVideoDoc), slug: row.slug });
        break;
    }
  }

  bundle.news.sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
  return bundle;
}

/** A draft, its history and media references must commit together. A stale
 * editor must not refresh media or receive a newer draft as their own save. */
async function saveArticle(
  db: D1Database, staff: StaffActor, slug: string, title: string,
  content: Record<string, unknown>, body: Record<string, unknown>, now: string,
) {
  const expected = body.expectedRevision ?? 0;
  const stale = () => new CmsV2Error(409, "Article changed. Your draft is still here. Review the latest version before saving again.");
  if (typeof expected !== "number" || !Number.isSafeInteger(expected) || expected < 0) throw stale();
  const id = docId("news", slug);
  const snapshot = JSON.stringify({ ...content, slug });
  const warnings = await validateAndIndexMedia(db, "news", slug, content, false);
  const eventId = crypto.randomUUID();
  const write = expected === 0
    ? db.prepare(`INSERT INTO cms_documents
        (id, kind, slug, title, status, draft_json, source, cms_edited, revision, updated_at, updated_by)
        VALUES (?, 'news', ?, ?, 'draft', ?, 'cms', 1, 1, ?, ?) ON CONFLICT DO NOTHING`)
      .bind(id, slug, title, snapshot, now, staff.email)
    : db.prepare(`UPDATE cms_documents SET title = ?, draft_json = ?, cms_edited = 1,
        revision = revision + 1, updated_at = ?, updated_by = ?
        WHERE id = ? AND revision = ? AND archived_at IS NULL AND status != 'archived'`)
      .bind(title, snapshot, now, staff.email, id, expected);
  // D1 batches execute in order in a transaction. Only the writer of the
  // preceding row may insert the event that authorizes the two index changes.
  const [result, history] = await db.batch([
    write,
    db.prepare(`INSERT INTO cms_revisions
      (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
      SELECT ?, ?, ?, 'save', ?, ?, ?, ?, ? WHERE changes() = 1`)
      .bind(eventId, id, expected + 1, snapshot, staff.email, staff.name, String(body.note || "Saved draft").slice(0, 200), now),
    db.prepare(`DELETE FROM cms_media_usage WHERE entity_type = 'cms' AND entity_id = ?
      AND EXISTS (SELECT 1 FROM cms_revisions WHERE id = ?)`).bind(id, eventId),
    db.prepare(`INSERT OR REPLACE INTO cms_media_usage (media_src, entity_type, entity_id, slot, updated_at)
      SELECT json_extract(value, '$.src'), 'cms', ?, json_extract(value, '$.slot'), ?
      FROM json_each(?) WHERE EXISTS (SELECT 1 FROM cms_revisions WHERE id = ?)`)
      .bind(id, now, JSON.stringify(collectImages(content)), eventId),
  ]);
  if (result.meta.changes !== 1 || history.meta.changes !== 1) throw stale();
  const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ? AND revision = ?")
    .bind(id, expected + 1).first<Record<string, unknown>>();
  if (!updated) throw stale();
  return json(200, { ok: true, document: rowToDoc(updated), warnings });
}

export async function handleCmsV2Api(
  path: string,
  request: Request,
  staff: StaffActor | null,
  db: D1Database,
): Promise<Response | null> {
  if (!path.startsWith("/api/cms/v2")) return null;
  if (!staff) return json(401, { error: "Please sign in to Operations to edit website content." });

  try {
    const url = new URL(request.url);

    if (path === "/api/cms/v2/list") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const kind = url.searchParams.get("kind");
      const includeArchived = url.searchParams.get("archived") === "1";
      const rows = kind
        ? (
            await db
              .prepare(
                includeArchived
                  ? "SELECT * FROM cms_documents WHERE kind = ? ORDER BY updated_at DESC"
                  : "SELECT * FROM cms_documents WHERE kind = ? AND archived_at IS NULL ORDER BY updated_at DESC",
              )
              .bind(kind)
              .all<Record<string, unknown>>()
          ).results ?? []
        : (
            await db
              .prepare(
                includeArchived
                  ? "SELECT * FROM cms_documents ORDER BY kind ASC, updated_at DESC"
                  : "SELECT * FROM cms_documents WHERE archived_at IS NULL ORDER BY kind ASC, updated_at DESC",
              )
              .all<Record<string, unknown>>()
          ).results ?? [];
      return json(200, { documents: rows.map(rowToDoc) });
    }

    if (path === "/api/cms/v2/revisions") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const kind = String(url.searchParams.get("kind") || "") as CmsDocumentKind;
      const slug = String(url.searchParams.get("slug") || "");
      const id = docId(kind, slug);
      const rows = (
        await db
          .prepare("SELECT id, revision, action, actor_email, actor_name, note, created_at FROM cms_revisions WHERE document_id = ? ORDER BY revision DESC LIMIT 40")
          .bind(id)
          .all()
      ).results ?? [];
      return json(200, { revisions: rows });
    }

    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    // A UTF-16 code unit needs at most three UTF-8 bytes. Preserve the
    // historical character cap even for drafts with non-ASCII text.
    const raw = await readBoundedText(request, 3 * 500_000).catch(() => null);
    if (raw === 408) return json(408, { error: "Content request interrupted." });
    if (raw === 413 || (raw && raw.length > 500_000)) return json(413, { error: "Content payload is too large." });
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw || "{}");
    } catch {
      return json(400, { error: "Invalid JSON." });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "Invalid JSON." });
    const kind = String(body.kind || "") as CmsDocumentKind;
    const slug = String(body.slug || "").trim().toLowerCase();
    if (!CMS_KINDS.includes(kind)) throw new CmsV2Error(400, "Choose a valid content type.");
    if (!SLUG_RE.test(slug)) throw new CmsV2Error(400, "Use lowercase letters, numbers, and hyphens for the URL slug.");

    const id = docId(kind, slug);
    const now = new Date().toISOString();

    if (path === "/api/cms/v2/save") {
      const content = body.content && typeof body.content === "object" ? (body.content as Record<string, unknown>) : null;
      if (!content) throw new CmsV2Error(400, "Content body is required.");
      const title = String(body.title || content.title || content.name || slug).trim().slice(0, 180);
      if (kind === "news") return await saveArticle(db, staff, slug, title, content, body, now);
      const warnings = await validateAndIndexMedia(db, kind, slug, content);
      const existing = await db.prepare("SELECT revision, status, published_json, published_revision, published_at FROM cms_documents WHERE id = ?").bind(id).first<{
        revision: number;
        status: string;
        published_json: string | null;
        published_revision: number | null;
        published_at: string | null;
      }>();
      const nextRev = existing ? Number(existing.revision) + 1 : 1;
      const draftStr = JSON.stringify({ ...content, slug });

      if (existing) {
        await db
          .prepare(
            `UPDATE cms_documents
             SET title = ?, draft_json = ?, cms_edited = 1, revision = ?, updated_at = ?, updated_by = ?, archived_at = NULL
             WHERE id = ?`,
          )
          .bind(title, draftStr, nextRev, now, staff.email, id)
          .run();
      } else {
        await db
          .prepare(
            `INSERT INTO cms_documents (
               id, kind, slug, title, status, draft_json, published_json, source, cms_edited,
               revision, published_revision, updated_at, updated_by
             ) VALUES (?, ?, ?, ?, 'draft', ?, NULL, 'cms', 1, 1, NULL, ?, ?)`,
          )
          .bind(id, kind, slug, title, draftStr, now, staff.email)
          .run();
      }

      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, 'save', ?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), id, nextRev, draftStr, staff.email, staff.name, String(body.note || "Saved draft").slice(0, 200), now)
        .run();

      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!), warnings });
    }

    if (path === "/api/cms/v2/publish") {
      const existing = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      if (!existing) throw new CmsV2Error(404, "Save a draft before publishing.");
      const draftObj = JSON.parse(String(existing.draft_json || "{}")) as Record<string, unknown>;
      const warnings = await validateAndIndexMedia(db, kind, slug, draftObj);
      if (kind === "news" && !draftObj.publishedAt) {
        draftObj.publishedAt = now;
      }
      const nextJson = JSON.stringify(draftObj);
      await db
        .prepare(
          `UPDATE cms_documents
           SET status = 'published', draft_json = ?, published_json = ?, published_revision = revision,
               scheduled_at = NULL, published_at = COALESCE(published_at, ?), archived_at = NULL, updated_at = ?, updated_by = ?
           WHERE id = ?`,
        )
        .bind(nextJson, nextJson, now, now, staff.email, id)
        .run();
      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, 'publish', ?, ?, ?, 'Published live', ?)`,
        )
        .bind(crypto.randomUUID(), id, Number(existing.revision), nextJson, staff.email, staff.name, now)
        .run();
      await promoteDueScheduledDocuments(db, now);
      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!), warnings });
    }

    if (path === "/api/cms/v2/schedule") {
      const scheduledAt = String(body.scheduledAt || "").trim();
      const parsedDate = Date.parse(scheduledAt);
      if (!scheduledAt || !Number.isFinite(parsedDate)) {
        throw new CmsV2Error(400, "Choose a valid publish date and time.");
      }
      const existing = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      if (!existing) throw new CmsV2Error(404, "Save a draft before scheduling.");
      const isoUtc = new Date(parsedDate).toISOString();
      await db
        .prepare(
          `UPDATE cms_documents
           SET status = 'scheduled', scheduled_at = ?, archived_at = NULL, updated_at = ?, updated_by = ?
           WHERE id = ?`,
        )
        .bind(isoUtc, now, staff.email, id)
        .run();
      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, 'schedule', ?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), id, Number(existing.revision), String(existing.draft_json), staff.email, staff.name, `Scheduled for ${scheduledAt}`, now)
        .run();
      // A time already in the past publishes straight away; anything else waits for the 5-minute cron.
      await promoteDueScheduledDocuments(db, now);
      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!) });
    }

    if (path === "/api/cms/v2/unpublish") {
      const existing = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      if (!existing) throw new CmsV2Error(404, "Document not found.");
      await db
        .prepare("UPDATE cms_documents SET status = 'draft', published_json = NULL, scheduled_at = NULL, updated_at = ?, updated_by = ? WHERE id = ?")
        .bind(now, staff.email, id)
        .run();
      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, 'unpublish', ?, ?, ?, 'Unpublished', ?)`,
        )
        .bind(crypto.randomUUID(), id, Number(existing.revision), String(existing.draft_json), staff.email, staff.name, now)
        .run();
      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!) });
    }

    if (path === "/api/cms/v2/archive" || path === "/api/cms/v2/restore") {
      const archiving = path.endsWith("/archive");
      const existing = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      if (!existing) throw new CmsV2Error(404, "Document not found.");
      await db
        .prepare(
          archiving
            ? "UPDATE cms_documents SET status = 'archived', published_json = NULL, archived_at = ?, updated_at = ?, updated_by = ? WHERE id = ?"
            : "UPDATE cms_documents SET status = 'draft', archived_at = NULL, updated_at = ?, updated_by = ? WHERE id = ?",
        )
        .bind(...(archiving ? [now, now, staff.email, id] : [now, staff.email, id]))
        .run();
      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), id, Number(existing.revision), archiving ? "archive" : "restore", String(existing.draft_json), staff.email, staff.name, archiving ? "Archived (soft hide)" : "Restored to draft", now)
        .run();
      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!) });
    }

    if (path === "/api/cms/v2/rollback") {
      const targetRev = Math.round(Number(body.revision || 0));
      const snap = await db
        .prepare("SELECT snapshot_json FROM cms_revisions WHERE document_id = ? AND revision = ? ORDER BY created_at DESC LIMIT 1")
        .bind(id, targetRev)
        .first<{ snapshot_json: string }>();
      if (!snap) throw new CmsV2Error(404, "Revision not found.");
      const existing = await db.prepare("SELECT revision FROM cms_documents WHERE id = ?").bind(id).first<{ revision: number }>();
      const nextRev = Number(existing?.revision || 0) + 1;
      await db
        .prepare("UPDATE cms_documents SET draft_json = ?, revision = ?, cms_edited = 1, updated_at = ?, updated_by = ? WHERE id = ?")
        .bind(snap.snapshot_json, nextRev, now, staff.email, id)
        .run();
      await db
        .prepare(
          `INSERT INTO cms_revisions (id, document_id, revision, action, snapshot_json, actor_email, actor_name, note, created_at)
           VALUES (?, ?, ?, 'rollback', ?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), id, nextRev, snap.snapshot_json, staff.email, staff.name, `Rolled back draft to revision ${targetRev}`, now)
        .run();
      const updated = await db.prepare("SELECT * FROM cms_documents WHERE id = ?").bind(id).first<Record<string, unknown>>();
      return json(200, { ok: true, document: rowToDoc(updated!) });
    }

    return json(404, { error: "CMS endpoint not found." });
  } catch (err) {
    if (err instanceof CmsV2Error) return json(err.status, { error: err.message });
    console.error(JSON.stringify({ level: "error", scope: "cms-v2", path, message: err instanceof Error ? err.message : String(err) }));
    return json(500, { error: "Could not save or load website content. Please try again." });
  }
}

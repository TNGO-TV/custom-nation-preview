/**
 * Staff Media Library (cn_media + cms_media_usage).
 *
 * - GET  /images/uploads/<id>.<ext>     public immutable image serving
 * - GET  /api/media                     staff: list library with alt text, category, white-bg flag, and where-used pages
 * - POST /api/media                     staff: upload JPEG/PNG/WebP (<= 1.4 MB, magic-number verified)
 * - POST /api/media/import-drive        staff: import an image from a Google Drive share URL or file ID
 * - PATCH /api/media/<id>               staff: update alt_text, category, has_white_bg, or archive/restore
 */
import { readBoundedBytes, readBoundedText } from "./bounded-text";
import { extractGoogleDriveFileId } from "../src/lib/cms-v2-types.ts";

const MAX_BYTES = 1_400_000;
const MEDIA_READ_MS = 30_000;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UPLOAD_PATH = /^\/images\/uploads\/([0-9a-f-]{36})\.(jpg|png|webp)$/;
const MEDIA_ID_PATH = /^\/api\/media\/([0-9a-f-]{36})$/;
const VALID_CATEGORIES = new Set(["lifestyle", "product", "logo", "hotspot", "news"]);

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/** Magic-number check so only real images are stored, whatever the header says. */
function sniff(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45) return "image/webp";
  return null;
}

async function readMetadata(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    const text = await readBoundedText(request, 16_384);
    if (typeof text === "number") return json(text, { error: "Please check the media details and try again." });
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    // Never echo malformed input.
  }
  return json(400, { error: "Could not read the media details." });
}

async function downloadImage(url: string, request: Request): Promise<Uint8Array | 408 | 413 | 502> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, MEDIA_READ_MS);
  try {
    request.signal?.addEventListener("abort", abort, { once: true });
    if (request.signal?.aborted) return 408;
    const upstream = await fetch(url, { redirect: "follow", signal: controller.signal });
    if (!upstream.ok) {
      void upstream.body?.cancel().catch(() => {});
      return 502;
    }
    return await readBoundedBytes(upstream, MAX_BYTES, controller.signal, MEDIA_READ_MS);
  } catch {
    return controller.signal.aborted ? 408 : 502;
  } finally {
    clearTimeout(timeout);
    request.signal?.removeEventListener("abort", abort);
  }
}

export async function handleMediaApi(
  path: string,
  request: Request,
  staff: { email: string } | null,
  db: D1Database,
): Promise<Response | null> {
  const upload = path.match(UPLOAD_PATH);
  if (upload) {
    if (request.method !== "GET" && request.method !== "HEAD") return json(405, { error: "Method not allowed." });
    const row = await db
      .prepare("SELECT content_type, data_base64 FROM cn_media WHERE id = ?")
      .bind(upload[1])
      .first<{ content_type: string; data_base64: string }>();
    if (!row || TYPES[row.content_type] !== upload[2]) return new Response("Not found", { status: 404 });
    const bytes = fromBase64(row.data_base64);
    return new Response(request.method === "HEAD" ? null : (bytes as unknown as BodyInit), {
      status: 200,
      headers: {
        "content-type": row.content_type,
        "content-length": String(bytes.length),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  }

  if (path !== "/api/media" && path !== "/api/media/import-drive" && !MEDIA_ID_PATH.test(path)) return null;
  if (!staff) return json(401, { error: "Staff sign-in required." });

  // PATCH /api/media/:id (metadata + archive)
  const idMatch = path.match(MEDIA_ID_PATH);
  if (idMatch) {
    if (request.method !== "PATCH") return json(405, { error: "Method not allowed." });
    const body = await readMetadata(request);
    if (body instanceof Response) return body;
    const altText = body.altText !== undefined ? String(body.altText).trim().slice(0, 200) : undefined;
    const category = body.category !== undefined && VALID_CATEGORIES.has(String(body.category)) ? String(body.category) : undefined;
    const hasWhiteBg = body.hasWhiteBg !== undefined ? (body.hasWhiteBg ? 1 : 0) : undefined;
    const archivedAt = body.archived === true ? new Date().toISOString() : body.archived === false ? null : undefined;

    const existing = await db.prepare("SELECT id, alt_text, category, has_white_bg, archived_at FROM cn_media WHERE id = ?").bind(idMatch[1]).first<Record<string, unknown>>();
    if (!existing) return json(404, { error: "Media item not found." });

    await db
      .prepare("UPDATE cn_media SET alt_text = ?, category = ?, has_white_bg = ?, archived_at = ? WHERE id = ?")
      .bind(
        altText !== undefined ? altText : String(existing.alt_text || ""),
        category !== undefined ? category : String(existing.category || "lifestyle"),
        hasWhiteBg !== undefined ? hasWhiteBg : Number(existing.has_white_bg || 0),
        archivedAt !== undefined ? archivedAt : (existing.archived_at ?? null),
        idMatch[1],
      )
      .run();
    return json(200, { ok: true });
  }

  // POST /api/media/import-drive
  if (path === "/api/media/import-drive") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    const body = await readMetadata(request);
    if (body instanceof Response) return body;
    const fileId = extractGoogleDriveFileId(String(body.driveUrl || body.fileId || ""));
    if (!fileId) return json(400, { error: "Paste a valid Google Drive share link or file ID." });
    const downloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
    const bytes = await downloadImage(downloadUrl, request);
    if (bytes === 408) return json(408, { error: "Image download interrupted. Please try again." });
    if (bytes === 502) {
      return json(502, { error: "Could not download that Google Drive file. Make sure link sharing is enabled ('Anyone with the link can view'), or download and drop the file directly." });
    }
    if (bytes === 413) return json(413, { error: "That Drive photo is larger than 1.4 MB. Download and upload it through the uploader so the browser resizes it automatically." });
    if (!bytes.length) return json(400, { error: "The Google Drive file was empty." });
    const type = sniff(bytes);
    if (!type) return json(415, { error: "That Drive link did not return a JPEG, PNG, or WebP image (check that the file is shared with link access)." });
    const id = crypto.randomUUID();
    const category = VALID_CATEGORIES.has(String(body.category)) ? String(body.category) : "lifestyle";
    const altText = String(body.altText || "").trim().slice(0, 200);
    const hasWhiteBg = body.hasWhiteBg ? 1 : 0;
    const name = String(body.name || `drive-${fileId.slice(0, 8)}.${TYPES[type]}`).slice(0, 160);
    await db
      .prepare(
        `INSERT INTO cn_media (id, content_type, data_base64, size, original_name, uploaded_by, created_at, alt_text, category, has_white_bg, drive_file_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, type, toBase64(bytes), bytes.length, name, staff.email, new Date().toISOString(), altText, category, hasWhiteBg, fileId)
      .run();
    return json(201, { ok: true, id, url: `/images/uploads/${id}.${TYPES[type]}` });
  }

  // GET /api/media
  if (request.method === "GET") {
    let rows: Record<string, unknown>[] = [];
    try {
      const res = await db
        .prepare(
          `SELECT id, content_type, size, width, height, original_name, uploaded_by, created_at,
                  alt_text, category, has_white_bg, drive_file_id, archived_at
           FROM cn_media WHERE archived_at IS NULL ORDER BY created_at DESC LIMIT 120`,
        )
        .all<Record<string, unknown>>();
      rows = res.results ?? [];
    } catch {
      const res = await db
        .prepare("SELECT id, content_type, size, width, height, original_name, uploaded_by, created_at FROM cn_media ORDER BY created_at DESC LIMIT 60")
        .all<Record<string, unknown>>();
      rows = res.results ?? [];
    }

    const usageMap = new Map<string, string[]>();
    try {
      const uses = (await db.prepare("SELECT media_src, entity_id FROM cms_media_usage").all<{ media_src: string; entity_id: string }>()).results ?? [];
      for (const u of uses) {
        const list = usageMap.get(u.media_src) ?? [];
        if (!list.includes(u.entity_id)) list.push(u.entity_id);
        usageMap.set(u.media_src, list);
      }
    } catch {
      // Usage table optional in legacy test DBs
    }

    return json(200, {
      items: rows.map((row) => {
        const url = `/images/uploads/${String(row.id)}.${TYPES[String(row.content_type)]}`;
        const usedOn = usageMap.get(url) ?? [];
        return {
          ...row,
          url,
          usedOn,
          duplicateWarning: usedOn.length > 1,
        };
      }),
    });
  }

  // POST /api/media (direct binary upload)
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const bytes = await readBoundedBytes(request, MAX_BYTES, request.signal, MEDIA_READ_MS).catch(() => 408 as const);
  if (bytes === 408) return json(408, { error: "Image upload interrupted. Please try again." });
  if (bytes === 413) return json(413, { error: "That photo is too large (max 1.4 MB after resizing)." });
  if (!bytes.length) return json(400, { error: "Choose a photo to upload." });
  const type = sniff(bytes);
  if (!type) return json(415, { error: "Upload a JPEG, PNG or WebP photo." });
  const url = new URL(request.url);
  const width = Number(url.searchParams.get("w") || 0) || null;
  const height = Number(url.searchParams.get("h") || 0) || null;
  // Older editor tabs still use the query parameter.
  let name = String(url.searchParams.get("name") || "").slice(0, 160);
  const encoded = request.headers.get("x-upload-name");
  if (encoded) {
    try {
      name = decodeURIComponent(encoded).slice(0, 160);
    } catch {
      return json(400, { error: "Invalid photo name." });
    }
  }
  const altText = String(url.searchParams.get("alt") || "").slice(0, 200);
  const category = VALID_CATEGORIES.has(String(url.searchParams.get("category"))) ? String(url.searchParams.get("category")) : "lifestyle";
  const hasWhiteBg = url.searchParams.get("whiteBg") === "1" ? 1 : 0;
  const id = crypto.randomUUID();
  try {
    await db
      .prepare(
        `INSERT INTO cn_media (id, content_type, data_base64, size, width, height, original_name, uploaded_by, created_at, alt_text, category, has_white_bg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, type, toBase64(bytes), bytes.length, width, height, name, staff.email, new Date().toISOString(), altText, category, hasWhiteBg)
      .run();
  } catch {
    await db
      .prepare(
        `INSERT INTO cn_media (id, content_type, data_base64, size, width, height, original_name, uploaded_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, type, toBase64(bytes), bytes.length, width, height, name, staff.email, new Date().toISOString())
      .run();
  }
  return json(201, { ok: true, id, url: `/images/uploads/${id}.${TYPES[type]}` });
}

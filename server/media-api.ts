/**
 * Staff photo uploads (cn_media). POST /api/media is staff-only (the access gate also checks
 * the Origin). Photos are public at /images/uploads/<id>.<ext> so they work anywhere the CMS
 * accepts an /images/ path.
 */
const MAX_BYTES = 1_400_000;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UPLOAD_PATH = /^\/images\/uploads\/([0-9a-f-]{36})\.(jpg|png|webp)$/;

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
  if (path !== "/api/media") return null;
  if (!staff) return json(401, { error: "Staff sign-in required." });
  if (request.method === "GET") {
    const rows = await db
      .prepare("SELECT id, content_type, size, width, height, original_name, uploaded_by, created_at FROM cn_media ORDER BY created_at DESC LIMIT 60")
      .all<{ id: string; content_type: string; size: number; width: number; height: number; original_name: string; uploaded_by: string; created_at: string }>();
    return json(200, {
      items: (rows.results || []).map((row) => ({ ...row, url: `/images/uploads/${row.id}.${TYPES[row.content_type]}` })),
    });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) return json(413, { error: "That photo is too large (max 1.4 MB after resizing)." });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) return json(400, { error: "Choose a photo to upload." });
  if (bytes.length > MAX_BYTES) return json(413, { error: "That photo is too large (max 1.4 MB after resizing)." });
  const type = sniff(bytes);
  if (!type) return json(415, { error: "Upload a JPEG, PNG or WebP photo." });
  const url = new URL(request.url);
  const width = Number(url.searchParams.get("w") || 0) || null;
  const height = Number(url.searchParams.get("h") || 0) || null;
  const name = String(url.searchParams.get("name") || "").slice(0, 160);
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO cn_media (id, content_type, data_base64, size, width, height, original_name, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, type, toBase64(bytes), bytes.length, width, height, name, staff.email, new Date().toISOString())
    .run();
  return json(201, { ok: true, id, url: `/images/uploads/${id}.${TYPES[type]}` });
}

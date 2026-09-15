import {
  actionSchema,
  parseContent,
  type EditorialContent,
  type EditorialKind,
} from "./cms-schema.ts";

export type SeedRecord = {
  kind: EditorialKind;
  slug: string;
  draft: EditorialContent;
  published: EditorialContent | null;
};
type Row = {
  kind: EditorialKind;
  slug: string;
  revision: number;
  draft_json: string;
  published_json: string | null;
  updated_at: string;
  updated_by: string;
};
export class CmsError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export const MAX_BODY_BYTES = 128 * 1024;
/** Release rejected request streams without buffering or parsing unauthorised payloads. */
export async function discardRequestBody(request: Request) {
  if (!request.body || request.bodyUsed || request.body.locked) return;
  const reader = request.body.getReader();
  let received = 0;
  try {
    while (received <= MAX_BODY_BYTES) {
      const chunk = await reader.read();
      if (chunk.done) return;
      received += chunk.value.byteLength;
    }
    await reader.cancel();
  } catch {
    /* Client already disconnected. */
  } finally {
    reader.releaseLock();
  }
}
export async function boundedJson(request: Request): Promise<unknown> {
  if (
    !/^application\/json(?:;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    throw new CmsError(415, "Send application/json.");
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    throw new CmsError(413, "Content is too large (128 KiB maximum).");
  const reader = request.body?.getReader();
  if (!reader) throw new CmsError(400, "A JSON body is required.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new CmsError(413, "Content is too large (128 KiB maximum).");
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new CmsError(400, "Invalid JSON.");
  }
}
function editorRecord(row: Row) {
  return {
    kind: row.kind,
    slug: row.slug,
    draft: parseContent(row.kind, row.slug, JSON.parse(row.draft_json)),
    revision: row.revision,
    visible: row.published_json !== null,
    hasDraft: row.draft_json !== row.published_json,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}
export async function readWorkspace(db: D1Database, seeds: SeedRecord[]) {
  const { results } = await db
    .prepare(
      "SELECT kind,slug,revision,draft_json,published_json,updated_at,updated_by FROM cn_editorial_records ORDER BY kind,slug",
    )
    .all<Row>();
  const records = new Map(
    seeds.map((s) => [
      `${s.kind}:${s.slug}`,
      {
        kind: s.kind,
        slug: s.slug,
        draft: s.draft,
        revision: 0,
        visible: s.published !== null,
        hasDraft: JSON.stringify(s.draft) !== JSON.stringify(s.published),
        updatedAt: "",
        updatedBy: "",
      },
    ]),
  );
  for (const row of results)
    records.set(`${row.kind}:${row.slug}`, editorRecord(row));
  return [...records.values()];
}
/** Query only publication columns. Drafts and staff/customer identity never enter this path. */
export async function readPublished(db: D1Database, seeds: SeedRecord[]) {
  const { results } = await db
    .prepare(
      "SELECT kind,slug,published_json FROM cn_editorial_records ORDER BY kind,slug",
    )
    .all<Pick<Row, "kind" | "slug" | "published_json">>();
  const records = new Map(
    seeds
      .filter((s) => s.published !== null)
      .map((s) => [
        `${s.kind}:${s.slug}`,
        { kind: s.kind, slug: s.slug, content: s.published! },
      ]),
  );
  for (const row of results) {
    const key = `${row.kind}:${row.slug}`;
    if (row.published_json === null) records.delete(key);
    else
      records.set(key, {
        kind: row.kind,
        slug: row.slug,
        content: parseContent(
          row.kind,
          row.slug,
          JSON.parse(row.published_json),
        ),
      });
  }
  return [...records.values()];
}
export async function mutateContent(
  db: D1Database,
  seeds: SeedRecord[],
  input: unknown,
  actor: string,
) {
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success)
    throw new CmsError(400, "Invalid action, kind, slug or revision.");
  const action = parsed.data;
  let content: EditorialContent | undefined;
  if (action.action === "save") {
    try {
      content = parseContent(action.kind, action.slug, action.content);
    } catch (error) {
      // Zod messages contain paths/rules, never echo the submitted document.
      const detail =
        error instanceof Error ? error.message : "Invalid content.";
      throw new CmsError(400, detail.slice(0, 2000));
    }
  } else if (action.content !== undefined)
    throw new CmsError(400, "Publish and unpublish use the saved draft.");
  const now = new Date().toISOString();
  const base = seeds.find(
    (s) => s.kind === action.kind && s.slug === action.slug,
  );
  let result: { revision: number } | null;
  if (action.revision === 0) {
    if (action.action !== "save")
      throw new CmsError(409, "Save the draft before changing publication.");
    result = await db
      .prepare(
        `INSERT INTO cn_editorial_records
      (kind,slug,revision,draft_json,published_json,updated_at,updated_by,last_action)
      VALUES (?,?,1,?,?,?,?, 'save') ON CONFLICT(kind,slug) DO NOTHING RETURNING revision`,
      )
      .bind(
        action.kind,
        action.slug,
        JSON.stringify(content),
        base?.published ? JSON.stringify(base.published) : null,
        now,
        actor,
      )
      .first<{ revision: number }>();
  } else {
    const sql =
      action.action === "save"
        ? "UPDATE cn_editorial_records SET draft_json=?,revision=revision+1,updated_at=?,updated_by=?,last_action='save' WHERE kind=? AND slug=? AND revision=? RETURNING revision"
        : action.action === "publish"
          ? "UPDATE cn_editorial_records SET published_json=draft_json,revision=revision+1,updated_at=?,updated_by=?,last_action='publish' WHERE kind=? AND slug=? AND revision=? RETURNING revision"
          : "UPDATE cn_editorial_records SET published_json=NULL,revision=revision+1,updated_at=?,updated_by=?,last_action='unpublish' WHERE kind=? AND slug=? AND revision=? RETURNING revision";
    const args = [now, actor, action.kind, action.slug, action.revision];
    if (action.action === "save") args.unshift(JSON.stringify(content));
    result = await db
      .prepare(sql)
      .bind(...args)
      .first<{ revision: number }>();
  }
  if (!result)
    throw new CmsError(
      409,
      "Another editor saved a newer version. Reopen the entry before saving.",
    );
  return { ok: true, revision: result.revision };
}

/**
 * Encrypted client licensing vault (cn_licensing_files).
 *
 * Security invariants:
 * - Only `secure@customnation.co.za` (case-insensitive) may download decrypted bytes or purge files after licence issue.
 * - All other staff and clients receive boolean/status tick metadata only.
 * - Files are encrypted at rest with AES-256-GCM using an HKDF-derived key from `LICENSING_VAULT_KEY || AUTH_SECRET`,
 *   tagged with `key_id` (`v1:vault` | `v1:auth`) so key rotation never breaks older blobs.
 * - Max file size: 1.4 MB raw (stays safely under Cloudflare D1's 2 MB value ceiling).
 */
import { ensureRelationalSchema } from "./db-bootstrap.ts";

export const LICENSING_VAULT_OWNER = "secure@customnation.co.za";
export const MAX_LICENSING_FILE_BYTES = 1_400_000;

export const LICENSING_CATEGORIES = [
  "id_document",
  "competency",
  "proof_of_address",
  "safe_photos",
  "saps_271",
] as const;

export type LicensingCategory = (typeof LICENSING_CATEGORIES)[number];

export class VaultError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "VaultError";
    this.status = status;
  }
}

export type VaultEnv = {
  LICENSING_VAULT_KEY?: string;
  AUTH_SECRET?: string;
};

export function isLicensingVaultOwner(email: string | null | undefined): boolean {
  return String(email || "").trim().toLowerCase() === LICENSING_VAULT_OWNER;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

async function deriveAesKey(secret: string, keyId: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey("raw", enc.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: enc.encode(`custom-nation-licensing-vault:${keyId}`),
      info: enc.encode("aes-256-gcm-v1"),
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function pickKeyMaterial(env: VaultEnv, requestedKeyId?: string): { keyId: string; secret: string } {
  const vault = String(env.LICENSING_VAULT_KEY || "").trim();
  const auth = String(env.AUTH_SECRET || "").trim();
  if (requestedKeyId === "v1:vault") {
    if (!vault) throw new VaultError(503, "Licensing vault key is unavailable.");
    return { keyId: "v1:vault", secret: vault };
  }
  if (requestedKeyId === "v1:auth") {
    if (!auth) throw new VaultError(503, "Vault decryption key is unavailable.");
    return { keyId: "v1:auth", secret: auth };
  }
  if (vault) return { keyId: "v1:vault", secret: vault };
  if (auth) return { keyId: "v1:auth", secret: auth };
  throw new VaultError(503, "Licensing encryption key is not configured.");
}

export type LicensingTick = {
  id: string;
  client_id: string;
  order_id: string | null;
  category: LicensingCategory;
  status: "missing" | "received" | "verified" | "purged_on_issue";
  original_name: string;
  size_bytes: number;
  uploaded_at: string;
  verified_at: string | null;
  purged_at: string | null;
  has_file: boolean;
};

const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export async function uploadLicensingFile(
  db: D1Database,
  env: VaultEnv,
  input: {
    clientId: string;
    orderId?: string | null;
    category: string;
    originalName: string;
    contentType: string;
    bytes: Uint8Array<ArrayBuffer>;
  },
): Promise<LicensingTick> {
  await ensureRelationalSchema(db);
  if (!LICENSING_CATEGORIES.includes(input.category as LicensingCategory)) {
    throw new VaultError(400, "Choose a valid licensing document type.");
  }
  if (!ALLOWED_TYPES.has(input.contentType)) {
    throw new VaultError(400, "Upload a PDF, JPEG, PNG, or WebP file.");
  }
  if (input.bytes.byteLength === 0) {
    throw new VaultError(400, "The uploaded file is empty.");
  }
  if (input.bytes.byteLength > MAX_LICENSING_FILE_BYTES) {
    throw new VaultError(413, "File is too large. Please keep each licensing file under 1.4 MB.");
  }

  const { keyId, secret } = pickKeyMaterial(env);
  const key = await deriveAesKey(secret, keyId);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, input.bytes));

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const safeName = String(input.originalName || "document").replace(/[^\w.\-() ]+/g, "_").slice(0, 140);

  await db
    .prepare(
      `INSERT INTO cn_licensing_files (
         id, client_id, order_id, category, status, original_name, content_type,
         size_bytes, key_id, iv_b64, ciphertext_b64, uploaded_at
       ) VALUES (?, ?, ?, ?, 'received', ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.clientId,
      input.orderId ?? null,
      input.category,
      safeName,
      input.contentType,
      input.bytes.byteLength,
      keyId,
      toBase64(iv),
      toBase64(encrypted),
      now,
    )
    .run();

  return {
    id,
    client_id: input.clientId,
    order_id: input.orderId ?? null,
    category: input.category as LicensingCategory,
    status: "received",
    original_name: safeName,
    size_bytes: input.bytes.byteLength,
    uploaded_at: now,
    verified_at: null,
    purged_at: null,
    has_file: true,
  };
}

/** Tick-only metadata list (safe for clients and non-vault staff — never returns ciphertext). */
export async function listLicensingTicks(db: D1Database, clientId: string): Promise<LicensingTick[]> {
  await ensureRelationalSchema(db);
  const rows = await db
    .prepare(
      `SELECT id, client_id, order_id, category, status, original_name, size_bytes,
              uploaded_at, verified_at, purged_at,
              CASE WHEN ciphertext_b64 IS NOT NULL AND ciphertext_b64 != '' THEN 1 ELSE 0 END AS has_file
       FROM cn_licensing_files
       WHERE client_id = ?
       ORDER BY uploaded_at DESC`,
    )
    .bind(clientId)
    .all<Record<string, unknown>>();

  return (rows.results ?? []).map((r) => ({
    id: String(r.id),
    client_id: String(r.client_id),
    order_id: r.order_id ? String(r.order_id) : null,
    category: String(r.category) as LicensingCategory,
    status: String(r.status) as LicensingTick["status"],
    original_name: String(r.original_name || ""),
    size_bytes: Number(r.size_bytes || 0),
    uploaded_at: String(r.uploaded_at || ""),
    verified_at: r.verified_at ? String(r.verified_at) : null,
    purged_at: r.purged_at ? String(r.purged_at) : null,
    has_file: Boolean(r.has_file),
  }));
}

/** Strictly restricted to secure@customnation.co.za. */
export async function downloadLicensingFile(
  db: D1Database,
  env: VaultEnv,
  fileId: string,
  actorEmail: string | null | undefined,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; contentType: string; originalName: string }> {
  if (!isLicensingVaultOwner(actorEmail)) {
    throw new VaultError(403, "Only secure@customnation.co.za can open licensing files.");
  }
  await ensureRelationalSchema(db);
  const row = await db
    .prepare("SELECT original_name, content_type, key_id, iv_b64, ciphertext_b64, status FROM cn_licensing_files WHERE id = ?")
    .bind(fileId)
    .first<{
      original_name: string;
      content_type: string;
      key_id: string;
      iv_b64: string;
      ciphertext_b64: string | null;
      status: string;
    }>();

  if (!row) throw new VaultError(404, "Licensing file not found.");
  if (!row.ciphertext_b64) throw new VaultError(410, "This file has already been purged after licence issue.");

  const { secret } = pickKeyMaterial(env, row.key_id);
  const key = await deriveAesKey(secret, row.key_id);
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(row.iv_b64) }, key, fromBase64(row.ciphertext_b64)),
  );
  return {
    bytes: plain,
    contentType: row.content_type || "application/octet-stream",
    originalName: row.original_name || "licensing-document",
  };
}

/** Delete encrypted file bytes once the client's licence is issued (secure@ only; audit tick kept). */
export async function purgeLicensingFilesOnIssue(
  db: D1Database,
  clientId: string,
  actorEmail: string | null | undefined,
): Promise<{ purgedCount: number }> {
  if (!isLicensingVaultOwner(actorEmail)) {
    throw new VaultError(403, "Only secure@customnation.co.za can purge licensing files.");
  }
  await ensureRelationalSchema(db);
  const now = new Date().toISOString();
  const res = await db
    .prepare(
      `UPDATE cn_licensing_files
       SET ciphertext_b64 = NULL, iv_b64 = '', status = 'purged_on_issue', purged_at = ?
       WHERE client_id = ? AND ciphertext_b64 IS NOT NULL`,
    )
    .bind(now, clientId)
    .run();

  const purgedCount = Number(res.meta?.changes ?? 0);
  await db
    .prepare(
      `INSERT INTO cn_audit_log (id, actor_email, actor_name, entity_type, entity_id, action, summary, diff_json, created_at)
       VALUES (?, ?, 'Licensing Vault', 'client', ?, 'purge-licensing-files', ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      LICENSING_VAULT_OWNER,
      clientId,
      `Purged ${purgedCount} licensing file(s) after licence issue`,
      JSON.stringify({ purgedCount }),
      now,
    )
    .run();

  return { purgedCount };
}

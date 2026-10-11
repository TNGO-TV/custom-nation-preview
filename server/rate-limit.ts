/**
 * Fixed-window rate limits in D1 (cn_auth_limits). Buckets are HMACs, so no raw IP or
 * email address is stored. One atomic upsert per check, safe under concurrent requests.
 */
import { env } from "cloudflare:workers";

export class RateLimitError extends Error {
  status = 429;
  constructor(message = "Too many attempts. Please wait a while and try again.") {
    super(message);
    this.name = "RateLimitError";
  }
}

function secret(): string {
  const value = String((env as unknown as { AUTH_SECRET?: string }).AUTH_SECRET || "");
  if (value.length < 32) throw new Error("AUTH_SECRET is not configured.");
  return value;
}

export async function hmacHex(value: string, key = secret()): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown"
  );
}

/**
 * Count one hit against `key` in a window of `windowSeconds`; throw RateLimitError past `limit`.
 */
export async function hit(db: D1Database, key: string, limit: number, windowSeconds: number, message?: string): Promise<void> {
  const now = Date.now();
  const window = Math.floor(now / (windowSeconds * 1000));
  const bucket = await hmacHex(`${key}:${windowSeconds}:${window}`);
  const expires = (window + 2) * windowSeconds * 1000;
  const row = await db
    .prepare(
      `INSERT INTO cn_auth_limits(bucket, count, expires_at) VALUES (?, 1, ?)
       ON CONFLICT(bucket) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`,
    )
    .bind(bucket, expires, limit)
    .first<{ count: number }>();
  if (!row) throw new RateLimitError(message);
  if (Math.random() < 0.05) {
    await db.prepare("DELETE FROM cn_auth_limits WHERE bucket IN (SELECT bucket FROM cn_auth_limits WHERE expires_at < ? LIMIT 200)").bind(now).run();
  }
}

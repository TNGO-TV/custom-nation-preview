/**
 * Cloudflare Turnstile bot check for client sign-up and sign-in.
 * Switched on when the Worker has TURNSTILE_SECRET_KEY (secret) and TURNSTILE_SITE_KEY (public).
 * Until then forms work as before. Never logs the secret or the visitor's token.
 */
import { env } from "cloudflare:workers";

type TurnstileEnv = { TURNSTILE_SECRET_KEY?: string; TURNSTILE_SITE_KEY?: string };

function tsEnv(): TurnstileEnv {
  return env as unknown as TurnstileEnv;
}

export function turnstileConfigured(): boolean {
  const config = tsEnv();
  return Boolean(config.TURNSTILE_SECRET_KEY?.trim() && config.TURNSTILE_SITE_KEY?.trim());
}

/** Public site key for the browser widget, or null when the check is off. */
export function turnstileSiteKey(): string | null {
  return turnstileConfigured() ? String(tsEnv().TURNSTILE_SITE_KEY).trim() : null;
}

/** true when the check is off, or Cloudflare confirms the token. */
export async function turnstilePasses(token: unknown, ip: string): Promise<boolean> {
  if (!turnstileConfigured()) return true;
  const response = String(token || "");
  if (!response || response.length > 2048) return false;
  const form = new FormData();
  form.append("secret", String(tsEnv().TURNSTILE_SECRET_KEY).trim());
  form.append("response", response);
  if (ip && ip !== "unknown") form.append("remoteip", ip);
  try {
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(10000),
    });
    const json = (await result.json().catch(() => ({}))) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

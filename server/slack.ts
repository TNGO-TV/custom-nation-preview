/**
 * Slack #cn-quotes alerts. The Worker posts through a Slack incoming webhook stored as the
 * CN_SLACK_QUOTES_WEBHOOK secret. When the secret is missing every call is a quiet no-op.
 * Never log, return or commit the webhook URL. A failed post never fails the client's request.
 */
import { env } from "cloudflare:workers";

type SlackEnv = { CN_SLACK_QUOTES_WEBHOOK?: string };

const OPS_URL = "https://customnation.co.za/operations";

function webhookUrl(): string {
  const raw = String((env as unknown as SlackEnv).CN_SLACK_QUOTES_WEBHOOK || "").trim();
  // Only Slack's own webhook host. Anything else is treated as not configured.
  return /^https:\/\/hooks\.slack\.com\/(services|workflows|triggers)\//.test(raw) ? raw : "";
}

export function slackQuotesConfigured(): boolean {
  return Boolean(webhookUrl());
}

/** Slack mrkdwn needs &, < and > escaped. */
export function slackEscape(value: string): string {
  return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export type SlackResult = { ok: boolean; skipped?: boolean; error?: string };

/** Post one message. Lines are joined with newlines; the Operations link is added at the end. */
export async function postQuotesSlack(title: string, lines: string[] = []): Promise<SlackResult> {
  const url = webhookUrl();
  if (!url) return { ok: false, skipped: true };
  const body = [`*${slackEscape(title)}*`, ...lines.filter(Boolean).map(slackEscape), `<${OPS_URL}|Open Operations>`]
    .join("\n")
    .slice(0, 3500);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: body }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error(`[slack] #cn-quotes post failed (${response.status})`);
      return { ok: false, error: `Slack returned ${response.status}.` };
    }
    return { ok: true };
  } catch {
    console.error("[slack] #cn-quotes post failed");
    return { ok: false, error: "Slack could not be reached." };
  }
}

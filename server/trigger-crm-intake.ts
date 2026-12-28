/**
 * Server-to-server Trigger CRM newsletter intake helper for Custom Nation.
 *
 * Calls Tank's `POST /v1/trigger/crm/intake/{form_id}` route (configured in Tank's
 * `TRIGGER_CRM_INTAKE_FORMS` with `kind: "newsletter"`).
 *
 * Fail-open and non-blocking: missing config cleanly no-ops, and any timeout,
 * network failure, or non-2xx response never blocks or fails the user's signup.
 * Never logs email addresses, names, or bearer tokens.
 */

const FORM_ID_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;
const REF_RE = /[^A-Za-z0-9._:-]/g;
const DEFAULT_FORM_ID = "customnation-newsletter";
const DEFAULT_TIMEOUT_MS = 3_000;

export type TriggerCrmIntakeConfig = {
  tankOrigin: string;
  token: string;
  formId: string;
};

export type TriggerCrmIntakeResult =
  | { forwarded: true; status: number }
  | { forwarded: false; reason: "unconfigured" | "upstream_error" | "timeout" | "network_error"; status?: number };

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Parse Tank intake settings from Worker env bindings (never falls back to client-exposed vars).
 * Returns null when required settings are missing or malformed so callers cleanly no-op.
 */
export function resolveTriggerCrmIntakeConfig(
  source?: Record<string, unknown>,
): TriggerCrmIntakeConfig | null {
  const env = source ?? (typeof process !== "undefined" ? (process.env as Record<string, unknown>) : {});
  const rawUrl = readString(env, "TANK_URL");
  const token =
    readString(env, "TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL");
  const formId = readString(env, "TRIGGER_CRM_INTAKE_FORM_ID") || DEFAULT_FORM_ID;

  if (!rawUrl || !token || /[\r\n]/.test(token) || !FORM_ID_RE.test(formId)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    (parsed.pathname !== "/" && parsed.pathname !== "")
  ) {
    return null;
  }

  return { tankOrigin: parsed.origin, token, formId };
}

function splitName(fullName?: string): { firstName?: string; lastName?: string } {
  const trimmed = (fullName || "").trim();
  if (!trimmed) return {};
  const parts = trimmed.split(/\s+/);
  const firstName = parts[0]?.slice(0, 255);
  const lastName = parts.slice(1).join(" ").slice(0, 255);
  return {
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
  };
}

function sanitizeRef(value?: string): string {
  const cleaned = (value || "custom-nation").replace(REF_RE, "-").slice(0, 64);
  return cleaned || "custom-nation";
}

export function buildTriggerNewsletterSubmission(input: {
  email: string;
  name?: string;
  ref?: string;
}): Record<string, string> {
  const { firstName, lastName } = splitName(input.name);
  const payload: Record<string, string> = {
    email: input.email.trim().toLowerCase(),
    ref: sanitizeRef(input.ref),
  };
  if (firstName) payload.first_name = firstName;
  if (lastName) payload.last_name = lastName;
  return payload;
}

export async function forwardNewsletterToTriggerCrm(
  input: { email: string; name?: string; ref?: string },
  options?: {
    env?: Record<string, unknown>;
    fetcher?: typeof fetch;
    timeoutMs?: number;
    requestId?: string;
  },
): Promise<TriggerCrmIntakeResult> {
  const config = resolveTriggerCrmIntakeConfig(options?.env);
  if (!config) {
    return { forwarded: false, reason: "unconfigured" };
  }

  const fetcher = options?.fetcher ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetcher(
      `${config.tankOrigin}/v1/trigger/crm/intake/${config.formId}`,
      {
        method: "POST",
        redirect: "error",
        headers: {
          "content-type": "application/json",
          ...(options?.requestId ? { "idempotency-key": options.requestId } : {}),
          authorization: `Bearer ${config.token}`,
        },
        body: JSON.stringify(buildTriggerNewsletterSubmission(input)),
        signal: controller.signal,
      },
    );
    if (timedOut) return { forwarded: false, reason: "timeout" };
    if (!response.ok) {
      console.warn(`[newsletter] Trigger CRM intake returned HTTP ${response.status}`);
      return { forwarded: false, status: response.status, reason: "upstream_error" };
    }
    return { forwarded: true, status: response.status };
  } catch (error) {
    const isAbort =
      timedOut ||
      (error !== null &&
        typeof error === "object" &&
        "name" in error &&
        (error as { name?: string }).name === "AbortError");
    console.warn(
      isAbort
        ? "[newsletter] Trigger CRM intake timed out"
        : "[newsletter] Trigger CRM intake request failed",
    );
    return { forwarded: false, reason: isAbort ? "timeout" : "network_error" };
  } finally {
    clearTimeout(timer);
  }
}

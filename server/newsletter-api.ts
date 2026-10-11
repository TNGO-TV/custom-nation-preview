/**
 * Public newsletter signup — company 2 (Custom Nation) only.
 * Soft-fails cleanly when Odoo is unset. Never exposes odoo.com hosts.
 */
import {
  CnOdooError,
  cnOdooCall,
  findOrCreateCnPartner,
  firstRecordId,
  odooConfigured,
  scrubPublicPayload,
} from "./odoo-cn";
import { clientIp, hit, RateLimitError } from "./rate-limit";

const json = (status: number, body: unknown) =>
  Response.json(scrubPublicPayload(body), {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

function readEmail(body: Record<string, unknown>) {
  return String(body.email || "")
    .trim()
    .toLowerCase();
}

function readName(body: Record<string, unknown>) {
  return String(body.name || "").trim().slice(0, 80);
}

const NEWSLETTER_LIST = "Custom Nation Newsletter";

/** The Email Marketing list sign-ups join. Created on first use. Best effort. */
async function newsletterListId(): Promise<number | null> {
  try {
    const found = await cnOdooCall<Array<{ id: number }>>("mailing.list", "search_read", {
      domain: [["name", "=", NEWSLETTER_LIST]],
      fields: ["id"],
      limit: 1,
    });
    if (found?.[0]?.id) return found[0].id;
    const created = await cnOdooCall<number | number[]>("mailing.list", "create", {
      vals_list: [{ name: NEWSLETTER_LIST, is_public: true }],
    });
    return firstRecordId(created);
  } catch {
    return null;
  }
}

/** Best-effort mailing.contact on the newsletter list. Partner create is the hard requirement. */
async function tryMailingContact(email: string, name: string, _partnerId: number) {
  const listId = await newsletterListId();
  try {
    const existing = await cnOdooCall<Array<{ id: number }>>("mailing.contact", "search_read", {
      domain: [["email", "=ilike", email]],
      fields: ["id"],
      limit: 1,
    });
    if (existing?.[0]?.id) {
      if (listId) {
        await cnOdooCall("mailing.contact", "write", { ids: [existing[0].id], vals: { list_ids: [[4, listId]] } });
      }
      return existing[0].id;
    }
    const created = await cnOdooCall<number | number[]>("mailing.contact", "create", {
      vals_list: [
        {
          name: name || email,
          email,
          ...(listId ? { list_ids: [[4, listId]] } : {}),
        },
      ],
    });
    return firstRecordId(created);
  } catch {
    return null;
  }
}

export async function handleNewsletterApi(request: Request, db?: D1Database): Promise<Response | null> {
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
  if (path !== "/api/newsletter") return null;
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4096) return json(413, { error: "Enter a valid email address." });
    body = JSON.parse(text) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return json(400, { error: "Enter a valid email address." });
  }
  if (String(body.website || "").trim()) return json(200, { ok: true });

  const email = readEmail(body);
  const name = readName(body);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "Enter a valid email address." });
  }

  if (db) {
    try {
      await hit(db, `newsletter-ip:${clientIp(request)}`, 8, 3600);
    } catch (error) {
      if (error instanceof RateLimitError) return json(429, { error: "Too many sign-ups from this connection. Please try again later." });
      throw error;
    }
  }

  if (!odooConfigured()) {
    return json(503, {
      error: "Newsletter signup is temporarily unavailable. Please try again later.",
    });
  }

  try {
    const partner = await findOrCreateCnPartner({ email, name: name || email });
    await tryMailingContact(email, name, partner.id);
    return json(200, { ok: true, existing: !partner.created });
  } catch (error) {
    if (error instanceof CnOdooError) {
      if (error.code === "ODOO_NOT_CONFIGURED") {
        return json(503, {
          error: "Newsletter signup is temporarily unavailable. Please try again later.",
        });
      }
      if (error.status === 400) return json(400, { error: error.message });
      return json(503, {
        error: "Newsletter signup is temporarily unavailable. Please try again later.",
      });
    }
    return json(503, {
      error: "Newsletter signup is temporarily unavailable. Please try again later.",
    });
  }
}

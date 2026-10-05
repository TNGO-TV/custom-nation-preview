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

/** Best-effort mailing.contact row. Partner create is the hard requirement. */
async function tryMailingContact(email: string, name: string, partnerId: number) {
  try {
    const existing = await cnOdooCall<Array<{ id: number }>>("mailing.contact", "search_read", {
      domain: [["email", "=ilike", email]],
      fields: ["id"],
      limit: 1,
    });
    if (existing?.[0]?.id) return existing[0].id;
    const created = await cnOdooCall<number | number[]>("mailing.contact", "create", {
      vals_list: [
        {
          name: name || email,
          email,
          company_id: 2,
          partner_id: partnerId,
        },
      ],
    });
    return firstRecordId(created);
  } catch {
    return null;
  }
}

export async function handleNewsletterApi(request: Request): Promise<Response | null> {
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
  if (path !== "/api/newsletter") return null;
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json(400, { error: "Enter a valid email address." });
  }

  const email = readEmail(body);
  const name = readName(body);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "Enter a valid email address." });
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

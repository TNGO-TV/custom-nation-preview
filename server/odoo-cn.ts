/**
 * Custom Nation Odoo JSON/2 client — company id 2 only.
 * Server-side only. Never put tngo-tv.odoo.com (or any odoo.com) into browser responses.
 */
import { env } from "cloudflare:workers";

export const CN_COMPANY_ID = 2 as const;
/** Private back-office host — do not expose in API JSON/HTML. */
const ODOO_JSON2 = "https://tngo-tv.odoo.com/json/2";

export class CnOdooError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type EnvWithKey = Cloudflare.Env & { CN_ODOO_API_KEY?: string };

function apiKey(): string {
  const key = (env as EnvWithKey).CN_ODOO_API_KEY?.trim();
  if (!key) {
    throw new CnOdooError(503, "ODOO_NOT_CONFIGURED", "Odoo bridge is not configured.");
  }
  return key;
}

function assertSafeName(value: string, label: string) {
  if (!/^[A-Za-z][A-Za-z0-9._]*$/.test(value)) {
    throw new CnOdooError(500, "INVALID_ODOO_METHOD", `Invalid Odoo ${label}.`);
  }
}

/** Strip accidental odoo/workers.dev URLs from values before they leave the Worker. */
export function scrubPublicPayload<T>(value: T): T {
  const text = JSON.stringify(value);
  if (!text) return value;
  if (/\.odoo\.com|workers\.dev|-odoo-/i.test(text)) {
    const cleaned = text
      .replace(/https?:\/\/[^\s"']*odoo\.com[^\s"']*/gi, "")
      .replace(/https?:\/\/[^\s"']*workers\.dev[^\s"']*/gi, "")
      .replace(/[^\s"']*-odoo-[^\s"']*/gi, "");
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      throw new CnOdooError(500, "SCRUB_FAILED", "Response contained a blocked host reference.");
    }
  }
  return value;
}

export function odooConfigured(): boolean {
  return Boolean((env as EnvWithKey).CN_ODOO_API_KEY?.trim());
}

export async function cnOdooCall<T = unknown>(
  model: string,
  method: string,
  params: Record<string, unknown> = {},
  extraContext: Record<string, unknown> = {},
  maxBytes = 1_000_000,
): Promise<T> {
  assertSafeName(model, "model");
  assertSafeName(method, "method");
  const key = apiKey();
  const prior =
    typeof params.context === "object" && params.context
      ? (params.context as Record<string, unknown>)
      : {};
  const body = {
    ...params,
    context: {
      ...prior,
      ...extraContext,
      allowed_company_ids: [CN_COMPANY_ID],
    },
  };
  const response = await fetch(`${ODOO_JSON2}/${model}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const buf = await response.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    throw new CnOdooError(502, "ODOO_RESPONSE_TOO_LARGE", "Odoo response was too large.");
  }
  const raw = new TextDecoder().decode(buf);
  if (!response.ok) {
    throw new CnOdooError(502, `ODOO_HTTP_${response.status}`, "Odoo request failed.");
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new CnOdooError(502, "ODOO_INVALID_JSON", "Odoo returned invalid JSON.");
  }
}

export async function assertCustomNationCompany(): Promise<{ id: number; name: string }> {
  const rows = await cnOdooCall<Array<{ id: number; name: string }>>("res.company", "read", {
    ids: [CN_COMPANY_ID],
    fields: ["id", "name"],
  });
  const row = rows?.[0];
  if (!row || row.id !== CN_COMPANY_ID || row.name !== "Custom Nation") {
    throw new CnOdooError(503, "COMPANY_MISMATCH", "Custom Nation company check failed.");
  }
  return row;
}

export type MatrixBrandRow = {
  id: number;
  name: string;
  defaultCode: string;
  attributeLineIds: number[];
  companyId: number;
};

export async function listCnMatrixTemplates(limit = 100): Promise<MatrixBrandRow[]> {
  const rows = await cnOdooCall<
    Array<{
      id: number;
      name: string;
      default_code: string | false;
      attribute_line_ids: number[];
      company_id: [number, string] | false;
    }>
  >("product.template", "search_read", {
    domain: [["company_id", "=", CN_COMPANY_ID]],
    fields: ["id", "name", "default_code", "attribute_line_ids", "company_id"],
    limit,
    order: "name asc",
  });
  return (rows || [])
    .filter((row) => Array.isArray(row.company_id) && row.company_id[0] === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name,
      defaultCode: row.default_code || "",
      attributeLineIds: row.attribute_line_ids || [],
      companyId: CN_COMPANY_ID,
    }));
}

type PartnerRow = { id: number; name: string; email: string; company_id: [number, string] | false };

export async function findOrCreateCnPartner(input: {
  name: string;
  email: string;
  phone?: string;
}): Promise<{ id: number; created: boolean }> {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new CnOdooError(400, "INVALID_EMAIL", "A valid customer email is required.");
  }
  const existing = await cnOdooCall<PartnerRow[]>("res.partner", "search_read", {
    domain: [
      ["email", "=ilike", email],
      ["company_id", "=", CN_COMPANY_ID],
    ],
    fields: ["id", "name", "email", "company_id"],
    limit: 1,
  });
  if (existing?.[0]?.id) {
    const company = existing[0].company_id;
    if (!Array.isArray(company) || company[0] !== CN_COMPANY_ID) {
      throw new CnOdooError(409, "PARTNER_COMPANY_MISMATCH", "Partner is not Custom Nation.");
    }
    return { id: existing[0].id, created: false };
  }
  const created = await cnOdooCall<number | number[]>("res.partner", "create", {
    vals_list: [
      {
        name: input.name.trim() || email,
        email,
        phone: input.phone?.trim() || false,
        company_id: CN_COMPANY_ID,
        type: "contact",
      },
    ],
  });
  const partnerId = Array.isArray(created) ? Number(created[0]) : Number(created);
  if (!partnerId) {
    throw new CnOdooError(502, "PARTNER_CREATE_FAILED", "Could not create customer.");
  }
  return { id: partnerId, created: true };
}

function variantDomainFromLines(lines: Array<{ name?: string; code?: string }>) {
  const codes = lines.map((l) => String(l.code || "").trim()).filter(Boolean);
  const names = lines.map((l) => String(l.name || "").trim()).filter(Boolean);
  if (codes.length) {
    return [
      ["default_code", "in", codes],
      ["company_id", "=", CN_COMPANY_ID],
    ] as unknown[];
  }
  if (names.length === 1) {
    return [
      ["name", "ilike", names[0]],
      ["company_id", "=", CN_COMPANY_ID],
    ] as unknown[];
  }
  return null;
}

export async function resolveCnProduct(lines: Array<{ name?: string; code?: string }>): Promise<{
  productId: number | null;
  templateId: number | null;
  matched: boolean;
  label: string;
}> {
  const domain = variantDomainFromLines(lines);
  if (domain) {
    const variants = await cnOdooCall<
      Array<{
        id: number;
        name: string;
        product_tmpl_id: [number, string];
        company_id: [number, string] | false;
      }>
    >("product.product", "search_read", {
      domain,
      fields: ["id", "name", "product_tmpl_id", "company_id"],
      limit: 5,
    });
    const hit = (variants || []).find(
      (row) => Array.isArray(row.company_id) && row.company_id[0] === CN_COMPANY_ID,
    );
    if (hit) {
      return {
        productId: hit.id,
        templateId: Array.isArray(hit.product_tmpl_id) ? hit.product_tmpl_id[0] : null,
        matched: true,
        label: hit.name,
      };
    }
  }
  const templates = await listCnMatrixTemplates(5);
  if (templates[0]) {
    const variants = await cnOdooCall<Array<{ id: number; name: string }>>(
      "product.product",
      "search_read",
      {
        domain: [
          ["product_tmpl_id", "=", templates[0].id],
          ["company_id", "=", CN_COMPANY_ID],
        ],
        fields: ["id", "name"],
        limit: 1,
      },
    );
    if (variants?.[0]) {
      return {
        productId: variants[0].id,
        templateId: templates[0].id,
        matched: false,
        label: variants[0].name,
      };
    }
  }
  return { productId: null, templateId: null, matched: false, label: "" };
}

export async function createCnSalesQuotation(input: {
  name: string;
  email: string;
  phone?: string;
  lines?: Array<{ name?: string; code?: string; qty?: number }>;
  message?: string;
  clientOrderRef?: string;
  markSent?: boolean;
}): Promise<{
  saleOrderId: number;
  state: string;
  companyId: number;
  productMatched: boolean;
  partnerId: number;
  partnerCreated: boolean;
}> {
  await assertCustomNationCompany();
  const partner = await findOrCreateCnPartner({
    name: input.name,
    email: input.email,
    phone: input.phone,
  });
  const lines = input.lines || [];
  const resolved = await resolveCnProduct(lines);
  const noteParts = [
    input.message?.trim() || "",
    lines.length
      ? "Matrix selection:\n" +
        lines.map((l) => `- ${l.code ? `[${l.code}] ` : ""}${l.name || "line"}`).join("\n")
      : "",
    !resolved.matched && resolved.productId
      ? "Product identity was approximate — staff must confirm matrix attributes on the quotation."
      : "",
    !resolved.productId
      ? "No Custom Nation product.product matched yet — quotation opened for staff to attach matrix lines."
      : "",
  ].filter(Boolean);

  const orderVals: Record<string, unknown> = {
    partner_id: partner.id,
    company_id: CN_COMPANY_ID,
    client_order_ref: input.clientOrderRef || false,
    note: noteParts.join("\n\n") || false,
  };

  if (resolved.productId) {
    orderVals.order_line = [
      [
        0,
        0,
        {
          product_id: resolved.productId,
          name: resolved.label || "Custom Nation build",
          product_uom_qty: lines[0]?.qty && lines[0].qty > 0 ? lines[0].qty : 1,
        },
      ],
    ];
  }

  const created = await cnOdooCall<number | number[]>("sale.order", "create", {
    vals_list: [orderVals],
  });
  const saleOrderId = Array.isArray(created) ? Number(created[0]) : Number(created);
  if (!saleOrderId) {
    throw new CnOdooError(502, "SALE_CREATE_FAILED", "Could not create Sales quotation.");
  }

  const check = await cnOdooCall<Array<{ id: number; company_id: [number, string]; state: string }>>(
    "sale.order",
    "read",
    { ids: [saleOrderId], fields: ["id", "company_id", "state"] },
  );
  const row = check?.[0];
  if (!row || !Array.isArray(row.company_id) || row.company_id[0] !== CN_COMPANY_ID) {
    throw new CnOdooError(500, "SALE_COMPANY_MISMATCH", "Created quotation failed company check.");
  }

  let state = row.state || "draft";
  if (input.markSent) {
    try {
      await cnOdooCall("sale.order", "action_quotation_sent", { ids: [saleOrderId] });
      const again = await cnOdooCall<Array<{ state: string }>>("sale.order", "read", {
        ids: [saleOrderId],
        fields: ["state"],
      });
      state = again?.[0]?.state || "sent";
    } catch {
      state = row.state || "draft";
    }
  }

  return {
    saleOrderId,
    state,
    companyId: CN_COMPANY_ID,
    productMatched: resolved.matched,
    partnerId: partner.id,
    partnerCreated: partner.created,
  };
}

/**
 * Custom Nation Books bridge.
 * Company 2 ("Custom Nation") only. Do not read or write any other company.
 * Creates res.partner + sale.order (quotation). Does not confirm the order
 * or create an invoice — steps 5–6 belong to the CRM teammate.
 * Never return the private host in API JSON.
 */
import { scrubPublicPayload } from "./quote-books-gate.mjs";

export const CN_COMPANY_ID = 2;
export const CN_COMPANY_NAME = "Custom Nation";

/** Private JSON-2 host for the existing multi-company database. Not for clients. */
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

export type CnQuoteLine = {
  code?: string;
  name?: string;
  qty?: number;
};

export type CnSalesQuotationInput = {
  name: string;
  email: string;
  phone?: string;
  lines?: CnQuoteLine[];
  message?: string;
  clientOrderRef?: string;
  /** Ops Send → Books passes false. Do not email the customer from Books. */
  markSent?: boolean;
};

export type CnSalesQuotationResult = {
  saleOrderId: number;
  state: string;
  companyId: typeof CN_COMPANY_ID;
  productMatched: boolean;
  partnerId: number;
  partnerCreated: boolean;
};

type OdooRow = Record<string, unknown>;

async function apiKey(): Promise<string> {
  const fromProcess = typeof process !== "undefined" ? process.env.CN_ODOO_API_KEY?.trim() : "";
  if (fromProcess) return fromProcess;
  try {
    const mod = (await import("cloudflare:workers")) as { env?: { CN_ODOO_API_KEY?: string } };
    const key = mod.env?.CN_ODOO_API_KEY?.trim();
    if (key) return key;
  } catch {
    /* Node tests and local Vite have no Workers binding. */
  }
  throw new CnOdooError(503, "ODOO_NOT_CONFIGURED", "Books bridge is not configured.");
}

export async function odooConfigured(): Promise<boolean> {
  try {
    await apiKey();
    return true;
  } catch {
    return false;
  }
}

function assertSafeName(value: string, label: string) {
  if (!/^[A-Za-z][A-Za-z0-9._]*$/.test(value)) {
    throw new CnOdooError(500, "INVALID_ODOO_METHOD", `Invalid Books ${label}.`);
  }
}

function asRows(value: unknown): OdooRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is OdooRow => !!row && typeof row === "object");
}

function companyIdOf(value: unknown): number | null {
  return Array.isArray(value) && typeof value[0] === "number" ? value[0] : null;
}

function idFromCreate(value: unknown): number {
  const id = Array.isArray(value) ? Number(value[0]) : Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

async function cnOdooCall(
  model: string,
  method: string,
  params: Record<string, unknown> = {},
  extraContext: Record<string, unknown> = {},
  maxBytes = 1_000_000,
): Promise<unknown> {
  assertSafeName(model, "model");
  assertSafeName(method, "method");
  const key = await apiKey();
  const prior =
    typeof params.context === "object" && params.context ? (params.context as Record<string, unknown>) : {};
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
    throw new CnOdooError(502, "ODOO_RESPONSE_TOO_LARGE", "Books response was too large.");
  }
  const raw = new TextDecoder().decode(buf);
  if (!response.ok) throw new CnOdooError(502, `ODOO_HTTP_${response.status}`, "Books request failed.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new CnOdooError(502, "ODOO_INVALID_JSON", "Books returned invalid JSON.");
  }
}

export async function assertCustomNationCompany() {
  const row = asRows(
    await cnOdooCall("res.company", "read", {
      ids: [CN_COMPANY_ID],
      fields: ["id", "name"],
    }),
  )[0];
  if (!row || row.id !== CN_COMPANY_ID || row.name !== CN_COMPANY_NAME) {
    throw new CnOdooError(503, "COMPANY_MISMATCH", "Custom Nation company check failed.");
  }
  return { id: CN_COMPANY_ID, name: CN_COMPANY_NAME };
}

export async function listCnMatrixTemplates(limit = 100) {
  const rows = asRows(
    await cnOdooCall("product.template", "search_read", {
      domain: [["company_id", "=", CN_COMPANY_ID]],
      fields: ["id", "name", "default_code", "attribute_line_ids", "company_id"],
      limit,
      order: "name asc",
    }),
  );
  return rows
    .filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID)
    .map((row) => ({
      id: Number(row.id),
      name: String(row.name ?? ""),
      defaultCode: String(row.default_code ?? ""),
      attributeLineIds: Array.isArray(row.attribute_line_ids) ? row.attribute_line_ids : [],
      companyId: CN_COMPANY_ID as typeof CN_COMPANY_ID,
    }));
}

export async function findOrCreateCnPartner(input: { name: string; email: string; phone?: string }) {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new CnOdooError(400, "INVALID_EMAIL", "A valid customer email is required.");
  }
  const existing = asRows(
    await cnOdooCall("res.partner", "search_read", {
      domain: [
        ["email", "=ilike", email],
        ["company_id", "=", CN_COMPANY_ID],
      ],
      fields: ["id", "name", "email", "company_id"],
      limit: 1,
    }),
  );
  if (existing[0]?.id) {
    if (companyIdOf(existing[0].company_id) !== CN_COMPANY_ID) {
      throw new CnOdooError(409, "PARTNER_COMPANY_MISMATCH", "Client is not Custom Nation.");
    }
    return { id: Number(existing[0].id), created: false };
  }
  const created = await cnOdooCall("res.partner", "create", {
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
  const partnerId = idFromCreate(created);
  if (!partnerId) throw new CnOdooError(502, "PARTNER_CREATE_FAILED", "Could not create the client.");
  return { id: partnerId, created: true };
}

function variantDomainFromLines(lines: CnQuoteLine[]) {
  const codes = lines.map((line) => String(line.code || "").trim()).filter(Boolean);
  const names = lines.map((line) => String(line.name || "").trim()).filter(Boolean);
  if (codes.length) return [["default_code", "in", codes], ["company_id", "=", CN_COMPANY_ID]];
  if (names.length === 1) return [["name", "ilike", names[0]], ["company_id", "=", CN_COMPANY_ID]];
  return null;
}

async function resolveCnProduct(lines: CnQuoteLine[]) {
  const domain = variantDomainFromLines(lines);
  if (domain) {
    const hit = asRows(
      await cnOdooCall("product.product", "search_read", {
        domain,
        fields: ["id", "name", "product_tmpl_id", "company_id"],
        limit: 5,
      }),
    ).find((row) => companyIdOf(row.company_id) === CN_COMPANY_ID);
    if (hit) {
      const template = hit.product_tmpl_id;
      return {
        productId: Number(hit.id),
        templateId: Array.isArray(template) ? Number(template[0]) : null,
        matched: true,
        label: String(hit.name ?? ""),
      };
    }
  }
  const templates = await listCnMatrixTemplates(5);
  if (templates[0]) {
    const variants = asRows(
      await cnOdooCall("product.product", "search_read", {
        domain: [
          ["product_tmpl_id", "=", templates[0].id],
          ["company_id", "=", CN_COMPANY_ID],
        ],
        fields: ["id", "name"],
        limit: 1,
      }),
    );
    if (variants[0]) {
      return {
        productId: Number(variants[0].id),
        templateId: templates[0].id,
        matched: false,
        label: String(variants[0].name ?? ""),
      };
    }
  }
  return { productId: null, templateId: null, matched: false, label: "" };
}

export async function createCnSalesQuotation(input: CnSalesQuotationInput): Promise<CnSalesQuotationResult> {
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
        lines.map((line) => `- ${line.code ? `[${line.code}] ` : ""}${line.name || "line"}`).join("\n")
      : "",
    !resolved.matched && resolved.productId
      ? "Product identity was approximate — staff must confirm matrix attributes on the quotation."
      : "",
    !resolved.productId
      ? "No Custom Nation product matched yet — quotation opened for staff to attach matrix lines."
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
  const created = await cnOdooCall("sale.order", "create", { vals_list: [orderVals] });
  const saleOrderId = idFromCreate(created);
  if (!saleOrderId) throw new CnOdooError(502, "SALE_CREATE_FAILED", "Could not create the Sales quotation.");
  const row = asRows(
    await cnOdooCall("sale.order", "read", {
      ids: [saleOrderId],
      fields: ["id", "company_id", "state"],
    }),
  )[0];
  if (!row || companyIdOf(row.company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(500, "SALE_COMPANY_MISMATCH", "Created quotation failed the company check.");
  }
  let state = String(row.state || "draft");
  if (input.markSent) {
    try {
      await cnOdooCall("sale.order", "action_quotation_sent", { ids: [saleOrderId] });
      const sent = asRows(
        await cnOdooCall("sale.order", "read", {
          ids: [saleOrderId],
          fields: ["state"],
        }),
      )[0];
      state = String(sent?.state || "sent");
    } catch {
      state = String(row.state || "draft");
    }
  }
  return scrubPublicPayload({
    saleOrderId,
    state,
    companyId: CN_COMPANY_ID,
    productMatched: resolved.matched,
    partnerId: partner.id,
    partnerCreated: partner.created,
  });
}

export { scrubPublicPayload };

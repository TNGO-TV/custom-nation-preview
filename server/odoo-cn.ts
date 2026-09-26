/**
 * Custom Nation Odoo JSON/2 client — company id 2 only.
 * Server-side only. Never put an Odoo host (or workers.dev) into browser responses.
 * CRM opportunity/activity attaches from Send→Books. Invoices are a separate accept step.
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
type Many2one = [number, string] | false;

const HARD_COMPANY_CODES = new Set([
  "COMPANY_MISMATCH",
  "SALE_COMPANY_MISMATCH",
  "COMPANY_WRITE_BLOCKED",
  "PARTNER_COMPANY_MISMATCH",
]);

/** Sale order states that already mean accepted/confirmed. This module never confirms an order. */
const INVOICEABLE_STATES = new Set(["sale", "done", "accepted"]);

function apiKey(): string {
  const key = (env as EnvWithKey).CN_ODOO_API_KEY?.trim();
  if (!key) {
    throw new CnOdooError(503, "ODOO_NOT_CONFIGURED", "Odoo bridge is not configured.");
  }
  return key;
}

function assertSafeName(value: string, label: string) {
  if (!/^_?[A-Za-z][A-Za-z0-9._]*$/.test(value)) {
    throw new CnOdooError(500, "INVALID_ODOO_METHOD", `Invalid Odoo ${label}.`);
  }
}

function blockedCompany(): never {
  throw new CnOdooError(500, "COMPANY_WRITE_BLOCKED", "Refusing a write outside Custom Nation.");
}

/** Reject any outgoing company id other than Custom Nation (2). */
function assertCnCompanyPayload(value: unknown): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) assertCnCompanyPayload(item);
    return;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key === "allowed_company_ids") {
      if (!Array.isArray(child) || child.length !== 1 || child[0] !== CN_COMPANY_ID) blockedCompany();
    } else if (key === "company_id") {
      const id = Array.isArray(child) ? child[0] : child;
      if (id !== CN_COMPANY_ID) blockedCompany();
    } else if (key === "company_ids") {
      blockedCompany();
    } else {
      assertCnCompanyPayload(child);
    }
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

export function firstRecordId(value: unknown): number | null {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = Number(value);
    return parsed > 0 ? parsed : null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const id = firstRecordId(item);
      if (id) return id;
    }
    return null;
  }
  if (value && typeof value === "object" && "id" in value) {
    return firstRecordId((value as { id: unknown }).id);
  }
  return null;
}

function companyIdOf(value: Many2one | number | undefined): number | null {
  if (typeof value === "number") return value;
  if (Array.isArray(value) && typeof value[0] === "number") return value[0];
  return null;
}

function clampLimit(limit: number | undefined, fallback = 50): number {
  if (limit == null || !Number.isInteger(limit)) return fallback;
  return Math.min(100, Math.max(1, limit));
}

function cleanText(value: string | undefined, max = 80): string {
  let text = "";
  for (const char of value || "") {
    const code = char.charCodeAt(0);
    const blocked = code < 9 || code === 11 || code === 12 || (code >= 14 && code < 32);
    if (!blocked) text += char;
  }
  return text.trim().slice(0, max);
}

function tomorrowIsoDate(): string {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 1);
  return deadline.toISOString().slice(0, 10);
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
  assertCnCompanyPayload(body);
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

async function cnModelHasField(model: string, field: string): Promise<boolean> {
  try {
    const spec = await cnOdooCall<Record<string, { type?: string }>>(model, "fields_get", {
      allfields: [field],
      attributes: ["type"],
    });
    return Boolean(spec && typeof spec === "object" && spec[field]);
  } catch {
    return false;
  }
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
      company_id: Many2one;
    }>
  >("product.template", "search_read", {
    domain: [["company_id", "=", CN_COMPANY_ID]],
    fields: ["id", "name", "default_code", "attribute_line_ids", "company_id"],
    limit,
    order: "name asc",
  });
  return (rows || [])
    .filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name,
      defaultCode: row.default_code || "",
      attributeLineIds: row.attribute_line_ids || [],
      companyId: CN_COMPANY_ID,
    }));
}

type PartnerRow = { id: number; name: string; email: string | false; phone?: string | false; company_id: Many2one };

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
    if (companyIdOf(existing[0].company_id) !== CN_COMPANY_ID) {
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
  const partnerId = firstRecordId(created);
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
        company_id: Many2one;
      }>
    >("product.product", "search_read", {
      domain,
      fields: ["id", "name", "product_tmpl_id", "company_id"],
      limit: 5,
    });
    const hit = (variants || []).find((row) => companyIdOf(row.company_id) === CN_COMPANY_ID);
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
    const variants = await cnOdooCall<Array<{ id: number; name: string }>>("product.product", "search_read", {
      domain: [
        ["product_tmpl_id", "=", templates[0].id],
        ["company_id", "=", CN_COMPANY_ID],
      ],
      fields: ["id", "name"],
      limit: 1,
    });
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

async function assertCnPartner(partnerId: number): Promise<void> {
  const rows = await cnOdooCall<PartnerRow[]>("res.partner", "read", {
    ids: [partnerId],
    fields: ["id", "company_id"],
  });
  const row = rows?.[0];
  if (!row || companyIdOf(row.company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(409, "PARTNER_COMPANY_MISMATCH", "Partner is not Custom Nation.");
  }
}

type SaleCheck = {
  id: number;
  company_id: Many2one;
  state: string;
  partner_id: Many2one;
  invoice_ids?: number[];
};

async function readCnSaleOrder(saleOrderId: number, fields: string[]): Promise<SaleCheck> {
  const rows = await cnOdooCall<SaleCheck[]>("sale.order", "read", {
    ids: [saleOrderId],
    fields,
  });
  const row = rows?.[0];
  if (!row || companyIdOf(row.company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(409, "SALE_COMPANY_MISMATCH", "Sales order is not Custom Nation.");
  }
  return row;
}

type LeadRow = {
  id: number;
  name?: string;
  company_id: Many2one;
  partner_id: Many2one;
  stage_id?: Many2one;
  probability?: number;
  email_from?: string | false;
  phone?: string | false;
};

async function findOpenOpportunity(partnerId: number, hasType: boolean): Promise<number | null> {
  const base: unknown[] = [
    ["partner_id", "=", partnerId],
    ["company_id", "=", CN_COMPANY_ID],
    ["active", "=", true],
    ["probability", "<", 100],
  ];
  if (hasType) base.push(["type", "=", "opportunity"]);
  const fields = ["id", "company_id", "partner_id"];
  const read = async (domain: unknown[]) =>
    cnOdooCall<LeadRow[]>("crm.lead", "search_read", {
      domain,
      fields,
      limit: 1,
      order: "id desc",
    });
  let rows: LeadRow[];
  try {
    rows = await read([...base, ["stage_id.is_won", "=", false]]);
  } catch {
    rows = await read(base);
  }
  const row = rows?.[0];
  if (!row) return null;
  if (companyIdOf(row.company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(409, "COMPANY_MISMATCH", "CRM opportunity is not Custom Nation.");
  }
  if (companyIdOf(row.partner_id) !== partnerId) return null;
  return row.id;
}

async function linkSaleOrderOpportunity(saleOrderId: number, opportunityId: number): Promise<void> {
  if (!(await cnModelHasField("sale.order", "opportunity_id"))) return;
  try {
    await cnOdooCall("sale.order", "write", {
      ids: [saleOrderId],
      vals: { opportunity_id: opportunityId },
    });
  } catch {
    // sale_crm may be absent or the field may reject the write. The quotation still stands.
  }
}

async function latestFollowUpId(opportunityId: number, summary: string): Promise<number | null> {
  const rows = await cnOdooCall<Array<{ id: number }>>("mail.activity", "search_read", {
    domain: [
      ["res_model", "=", "crm.lead"],
      ["res_id", "=", opportunityId],
      ["summary", "=", summary],
    ],
    fields: ["id"],
    limit: 1,
    order: "id desc",
  });
  return rows?.[0]?.id ?? null;
}

async function createFollowUpActivity(opportunityId: number, saleOrderId: number): Promise<number | null> {
  const dateDeadline = tomorrowIsoDate();
  const summary = "Custom Nation quotation follow-up";
  const note = `Follow up Sales quotation ${saleOrderId}.`;
  try {
    const scheduled = await cnOdooCall<unknown>("crm.lead", "activity_schedule", {
      ids: [opportunityId],
      act_type_xmlid: "mail.mail_activity_data_todo",
      date_deadline: dateDeadline,
      summary,
      note,
    });
    const scheduledId = firstRecordId(scheduled);
    if (scheduledId) return scheduledId;
    try {
      return await latestFollowUpId(opportunityId, summary);
    } catch {
      return null;
    }
  } catch {
    // Fall through to a direct activity create.
  }
  try {
    const models = await cnOdooCall<Array<{ id: number }>>("ir.model", "search_read", {
      domain: [["model", "=", "crm.lead"]],
      fields: ["id"],
      limit: 1,
    });
    const types = await cnOdooCall<Array<{ id: number; name: string }>>("mail.activity.type", "search_read", {
      domain: [],
      fields: ["id", "name"],
      limit: 8,
    });
    const modelId = models?.[0]?.id;
    const type =
      (types || []).find((row) => /follow|to-?do|todo/i.test(row.name || "")) || types?.[0];
    if (!modelId || !type?.id) return null;
    const created = await cnOdooCall<unknown>("mail.activity", "create", {
      vals_list: [
        {
          res_model_id: modelId,
          res_id: opportunityId,
          activity_type_id: type.id,
          summary,
          note,
          date_deadline: dateDeadline,
        },
      ],
    });
    return firstRecordId(created);
  } catch {
    return null;
  }
}

export async function ensureCnCrmOpportunityFromSaleOrder(input: {
  saleOrderId: number;
  partnerId: number;
  partnerName: string;
  email: string;
  phone?: string;
  clientOrderRef?: string;
  note?: string;
}): Promise<{ opportunityId: number; created: boolean; activityId: number | null }> {
  await assertCustomNationCompany();
  const sale = await readCnSaleOrder(input.saleOrderId, ["id", "company_id", "state", "partner_id"]);
  if (companyIdOf(sale.partner_id) !== input.partnerId) {
    throw new CnOdooError(409, "PARTNER_MISMATCH", "Sales order partner does not match.");
  }
  await assertCnPartner(input.partnerId);

  const hasType = await cnModelHasField("crm.lead", "type");
  const existingId = await findOpenOpportunity(input.partnerId, hasType);
  let opportunityId = existingId;
  let created = false;
  if (!opportunityId) {
    const ref = cleanText(input.clientOrderRef, 80);
    const partnerName = cleanText(input.partnerName, 120) || cleanText(input.email, 120) || "quotation";
    const vals: Record<string, unknown> = {
      name: (ref ? `Custom Nation ${ref}` : `Custom Nation — ${partnerName}`).slice(0, 200),
      partner_id: input.partnerId,
      email_from: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || false,
      company_id: CN_COMPANY_ID,
      description: cleanText(
        [input.note?.trim() || "", `Sales quotation ${input.saleOrderId}.`].filter(Boolean).join("\n\n"),
        4000,
      ),
    };
    if (hasType) vals.type = "opportunity";
    const createdLead = await cnOdooCall<unknown>("crm.lead", "create", { vals_list: [vals] });
    opportunityId = firstRecordId(createdLead);
    if (!opportunityId) {
      throw new CnOdooError(502, "CRM_CREATE_FAILED", "Could not create the CRM opportunity.");
    }
    created = true;
  }

  const check = await cnOdooCall<LeadRow[]>("crm.lead", "read", {
    ids: [opportunityId],
    fields: ["id", "company_id", "partner_id"],
  });
  const lead = check?.[0];
  if (!lead || companyIdOf(lead.company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(409, "COMPANY_MISMATCH", "CRM opportunity is not Custom Nation.");
  }
  if (companyIdOf(lead.partner_id) !== input.partnerId) {
    throw new CnOdooError(409, "PARTNER_MISMATCH", "CRM opportunity partner does not match.");
  }

  await linkSaleOrderOpportunity(input.saleOrderId, opportunityId);
  const activityId = await createFollowUpActivity(opportunityId, input.saleOrderId);
  return { opportunityId, created, activityId };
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
  opportunityId: number | null;
  opportunityCreated: boolean;
  activityId: number | null;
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
      ? "Matrix selection:\n" + lines.map((l) => `- ${l.code ? `[${l.code}] ` : ""}${l.name || "line"}`).join("\n")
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
  const saleOrderId = firstRecordId(created);
  if (!saleOrderId) {
    throw new CnOdooError(502, "SALE_CREATE_FAILED", "Could not create Sales quotation.");
  }

  const row = await readCnSaleOrder(saleOrderId, ["id", "company_id", "state", "partner_id"]);
  let state = row.state || "draft";
  if (input.markSent) {
    try {
      await cnOdooCall("sale.order", "action_quotation_sent", { ids: [saleOrderId] });
      const again = await cnOdooCall<Array<{ state: string; company_id: Many2one }>>("sale.order", "read", {
        ids: [saleOrderId],
        fields: ["state", "company_id"],
      });
      const sent = again?.[0];
      if (!sent || companyIdOf(sent.company_id) !== CN_COMPANY_ID) {
        throw new CnOdooError(409, "SALE_COMPANY_MISMATCH", "Sales order is not Custom Nation.");
      }
      state = sent.state || "sent";
    } catch (error) {
      if (error instanceof CnOdooError && HARD_COMPANY_CODES.has(error.code)) throw error;
      state = row.state || "draft";
    }
  }

  let opportunityId: number | null = null;
  let opportunityCreated = false;
  let activityId: number | null = null;
  try {
    const crm = await ensureCnCrmOpportunityFromSaleOrder({
      saleOrderId,
      partnerId: partner.id,
      partnerName: input.name,
      email: input.email,
      phone: input.phone,
      clientOrderRef: input.clientOrderRef,
      note: noteParts.join("\n\n"),
    });
    opportunityId = crm.opportunityId;
    opportunityCreated = crm.created;
    activityId = crm.activityId;
  } catch (error) {
    if (error instanceof CnOdooError && HARD_COMPANY_CODES.has(error.code)) throw error;
    const code = error instanceof CnOdooError ? error.code : "CRM_ATTACH_FAILED";
    console.error(`[odoo-cn] crm attach skipped: ${code}`);
  }

  return {
    saleOrderId,
    state,
    companyId: CN_COMPANY_ID,
    productMatched: resolved.matched,
    partnerId: partner.id,
    partnerCreated: partner.created,
    opportunityId,
    opportunityCreated,
    activityId,
  };
}

export type CnCrmPartner = {
  id: number;
  name: string;
  email: string;
  phone: string;
  companyId: number;
};

export async function listCnCrmPartners(input: { q?: string; limit?: number } = {}): Promise<CnCrmPartner[]> {
  await assertCustomNationCompany();
  const q = cleanText(input.q, 80);
  const domain: unknown[] = q
    ? ["|", ["name", "ilike", q], ["email", "ilike", q], ["company_id", "=", CN_COMPANY_ID]]
    : [["company_id", "=", CN_COMPANY_ID]];
  const rows = await cnOdooCall<PartnerRow[]>("res.partner", "search_read", {
    domain,
    fields: ["id", "name", "email", "phone", "company_id"],
    limit: clampLimit(input.limit),
    order: "name asc",
  });
  return (rows || [])
    .filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name || "",
      email: row.email || "",
      phone: row.phone || "",
      companyId: CN_COMPANY_ID,
    }));
}

export type CnCrmOpportunity = {
  id: number;
  name: string;
  partnerId: number | null;
  stage: string;
  probability: number;
  companyId: number;
};

export async function listCnCrmOpportunities(
  input: { stage?: string; partnerId?: number; limit?: number } = {},
): Promise<CnCrmOpportunity[]> {
  await assertCustomNationCompany();
  const hasType = await cnModelHasField("crm.lead", "type");
  const domain: unknown[] = [["company_id", "=", CN_COMPANY_ID]];
  if (hasType) domain.push(["type", "=", "opportunity"]);
  const stage = cleanText(input.stage, 80);
  if (stage) domain.push(["stage_id.name", "ilike", stage]);
  if (input.partnerId && Number.isInteger(input.partnerId) && input.partnerId > 0) {
    domain.push(["partner_id", "=", input.partnerId]);
  }
  const rows = await cnOdooCall<LeadRow[]>("crm.lead", "search_read", {
    domain,
    fields: ["id", "name", "partner_id", "stage_id", "probability", "company_id"],
    limit: clampLimit(input.limit),
    order: "id desc",
  });
  return (rows || [])
    .filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name || "",
      partnerId: companyIdOf(row.partner_id),
      stage: Array.isArray(row.stage_id) ? row.stage_id[1] : "",
      probability: typeof row.probability === "number" ? row.probability : 0,
      companyId: CN_COMPANY_ID,
    }));
}

export type CnCrmActivity = {
  id: number;
  opportunityId: number;
  summary: string;
  deadline: string;
  companyId: number;
};

export async function listCnCrmActivities(input: { limit?: number } = {}): Promise<CnCrmActivity[]> {
  await assertCustomNationCompany();
  const leads = await cnOdooCall<LeadRow[]>("crm.lead", "search_read", {
    domain: [["company_id", "=", CN_COMPANY_ID]],
    fields: ["id", "company_id"],
    limit: 200,
    order: "id desc",
  });
  const leadIds = (leads || []).filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID).map((row) => row.id);
  if (!leadIds.length) return [];
  const rows = await cnOdooCall<
    Array<{ id: number; res_id: number; summary: string | false; date_deadline: string | false }>
  >("mail.activity", "search_read", {
    domain: [
      ["res_model", "=", "crm.lead"],
      ["res_id", "in", leadIds],
    ],
    fields: ["id", "res_id", "summary", "date_deadline"],
    limit: clampLimit(input.limit),
    order: "date_deadline asc, id desc",
  });
  const allowed = new Set(leadIds);
  return (rows || [])
    .filter((row) => allowed.has(row.res_id))
    .map((row) => ({
      id: row.id,
      opportunityId: row.res_id,
      summary: row.summary || "",
      deadline: row.date_deadline || "",
      companyId: CN_COMPANY_ID,
    }));
}

type MoveRow = {
  id: number;
  state: string;
  company_id: Many2one;
  move_type: string;
  partner_id: Many2one;
};

async function readInvoiceIds(saleOrderId: number): Promise<number[]> {
  const sale = await readCnSaleOrder(saleOrderId, ["id", "company_id", "state", "partner_id", "invoice_ids"]);
  return Array.isArray(sale.invoice_ids) ? sale.invoice_ids.filter((id) => Number.isInteger(id) && id > 0) : [];
}

async function createInvoiceViaWizard(saleOrderId: number): Promise<void> {
  const created = await cnOdooCall<unknown>(
    "sale.advance.payment.inv",
    "create",
    {
      vals_list: [
        {
          advance_payment_method: "delivered",
          sale_order_ids: [[6, 0, [saleOrderId]]],
        },
      ],
    },
    {
      active_model: "sale.order",
      active_id: saleOrderId,
      active_ids: [saleOrderId],
    },
  );
  const wizardId = firstRecordId(created);
  if (!wizardId) {
    throw new CnOdooError(502, "INVOICE_WIZARD_FAILED", "Could not open the invoice wizard.");
  }
  await cnOdooCall("sale.advance.payment.inv", "create_invoices", { ids: [wizardId] });
}

async function ensureInvoiceIds(saleOrderId: number): Promise<number[]> {
  const existing = await readInvoiceIds(saleOrderId);
  if (existing.length) return existing;
  try {
    await createInvoiceViaWizard(saleOrderId);
  } catch (error) {
    if (error instanceof CnOdooError && HARD_COMPANY_CODES.has(error.code)) throw error;
  }
  const afterWizard = await readInvoiceIds(saleOrderId);
  if (afterWizard.length) return afterWizard;
  await cnOdooCall("sale.order", "_create_invoices", { ids: [saleOrderId] });
  const created = await readInvoiceIds(saleOrderId);
  if (!created.length) {
    throw new CnOdooError(502, "INVOICE_CREATE_FAILED", "Could not create the invoice.");
  }
  return created;
}

/**
 * Create and post an invoice only after the Custom Nation sales order is already accepted.
 * Does not confirm the order.
 */
export async function ensureCnInvoiceAfterAccept(input: {
  saleOrderId: number;
  partnerId: number;
}): Promise<{ invoiceId: number; state: string; companyId: number }> {
  await assertCustomNationCompany();
  if (!Number.isInteger(input.saleOrderId) || input.saleOrderId <= 0) {
    throw new CnOdooError(400, "INVALID_SALE_ORDER", "A Custom Nation sales order id is required.");
  }
  if (!Number.isInteger(input.partnerId) || input.partnerId <= 0) {
    throw new CnOdooError(400, "INVALID_PARTNER", "A Custom Nation partner id is required.");
  }
  const sale = await readCnSaleOrder(input.saleOrderId, ["id", "company_id", "state", "partner_id", "invoice_ids"]);
  if (companyIdOf(sale.partner_id) !== input.partnerId) {
    throw new CnOdooError(409, "PARTNER_MISMATCH", "Sales order partner does not match.");
  }
  await assertCnPartner(input.partnerId);
  if (!INVOICEABLE_STATES.has(sale.state)) {
    throw new CnOdooError(
      409,
      "ORDER_NOT_ACCEPTED",
      "Sales order is not in an accepted state. Confirm acceptance before invoicing. This helper does not confirm the order.",
    );
  }

  const invoiceIds = await ensureInvoiceIds(input.saleOrderId);
  const moves = await cnOdooCall<MoveRow[]>("account.move", "read", {
    ids: invoiceIds,
    fields: ["id", "state", "company_id", "move_type", "partner_id"],
  });
  const invoice = (moves || []).find(
    (row) =>
      row.move_type === "out_invoice" &&
      companyIdOf(row.company_id) === CN_COMPANY_ID &&
      companyIdOf(row.partner_id) === input.partnerId,
  );
  if (!invoice) {
    throw new CnOdooError(409, "INVOICE_COMPANY_MISMATCH", "Invoice is not a Custom Nation customer invoice.");
  }
  let state = invoice.state;
  if (state === "draft") {
    try {
      await cnOdooCall("account.move", "action_post", { ids: [invoice.id] });
    } catch {
      throw new CnOdooError(502, "INVOICE_POST_FAILED", "Invoice was created but could not be posted.");
    }
    const posted = await cnOdooCall<MoveRow[]>("account.move", "read", {
      ids: [invoice.id],
      fields: ["id", "state", "company_id", "move_type", "partner_id"],
    });
    const row = posted?.[0];
    if (!row || companyIdOf(row.company_id) !== CN_COMPANY_ID || companyIdOf(row.partner_id) !== input.partnerId) {
      throw new CnOdooError(409, "INVOICE_COMPANY_MISMATCH", "Invoice is not a Custom Nation customer invoice.");
    }
    state = row.state || "posted";
  }
  return { invoiceId: invoice.id, state, companyId: CN_COMPANY_ID };
}

/**
 * Custom Nation Odoo JSON/2 client — company id 2 only.
 * Server-side only. Never put an Odoo host (or workers.dev) into browser responses.
 * CRM attaches on Send→Books. Invoice runs only after an explicit accept signal.
 */
import { env } from "cloudflare:workers";
import { buildPartQueries, matchPart, orderLineCommands, type CatalogueProduct, type PartMatch } from "../src/lib/odoo-build-match";
import { SHELF_PRODUCT_FIELDS, USA_TILE_PRICE_FIELDS } from "../src/lib/usa-live-prices.mjs";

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

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Backoff for Odoo 429/503 — prefer Retry-After seconds (cap 10s), else ~400ms then ~1200ms. */
function odooRetryDelayMs(response: Response, attempt: number): number {
  const raw = response.headers.get("Retry-After");
  if (raw) {
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(Math.ceil(seconds * 1000), 10_000);
    }
  }
  return attempt === 0 ? 400 : 1200;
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
  const payload = JSON.stringify(body);
  const maxRetries = 2; // up to 2 retries on 429/503 only (not 401/403/400)
  let lastStatus = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(`${ODOO_JSON2}/${model}/${method}`, {
      method: "POST",
      headers: {
        Authorization: `bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: payload,
    });
    lastStatus = response.status;

    // Retry 429 (and 503) with backoff; do not retry 401/403/400.
    if ((response.status === 429 || response.status === 503) && attempt < maxRetries) {
      await sleepMs(odooRetryDelayMs(response, attempt));
      continue;
    }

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

  throw new CnOdooError(502, `ODOO_HTTP_${lastStatus || 429}`, "Odoo request failed.");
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

export type CnUsaTilePriceRow = {
  name: string;
  default_code: string | false;
  list_price: number;
  company_id: Many2one;
};

/** Sales price for curated /usa seed codes. Company 2 only. Never requests cost. */
export async function listCnUsaTilePrices(codes: string[]): Promise<CnUsaTilePriceRow[]> {
  const unique = [...new Set(codes.map((code) => code.trim()).filter(Boolean))];
  if (!unique.length) return [];
  await assertCustomNationCompany();
  const rows = await cnOdooCall<CnUsaTilePriceRow[]>("product.product", "search_read", {
    domain: [
      ["default_code", "in", unique],
      ["company_id", "=", CN_COMPANY_ID],
    ],
    fields: [...USA_TILE_PRICE_FIELDS],
    limit: unique.length,
  });
  return (rows || []).filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID);
}

export type CnShelfProductRow = {
  name: string;
  default_code: string | false;
  list_price: number;
  company_id: Many2one;
  sale_ok?: boolean;
  categ_id?: Many2one;
  public_categ_ids?: number[];
};

export type CnPublicCategoryRow = { id: number; name: string };

const SHELF_PRODUCT_LIMIT = 400;

/**
 * Company-2 products that can be sold. Sales fields only.
 * eCommerce category is public_categ_ids. If that field is unavailable, the
 * internal category still comes back on categ_id. Never requests cost.
 */
export async function listCnShelfProducts(): Promise<{
  products: CnShelfProductRow[];
  categories: CnPublicCategoryRow[];
}> {
  await assertCustomNationCompany();
  const domain = [
    ["company_id", "=", CN_COMPANY_ID],
    ["sale_ok", "=", true],
  ];
  const fields = [...SHELF_PRODUCT_FIELDS];
  let products: CnShelfProductRow[] = [];
  try {
    products =
      (await cnOdooCall<CnShelfProductRow[]>("product.product", "search_read", {
        domain,
        fields,
        limit: SHELF_PRODUCT_LIMIT,
        order: "name asc",
      })) || [];
  } catch {
    products =
      (await cnOdooCall<CnShelfProductRow[]>("product.product", "search_read", {
        domain,
        fields: fields.filter((field) => field !== "public_categ_ids"),
        limit: SHELF_PRODUCT_LIMIT,
        order: "name asc",
      })) || [];
  }
  const rows = products.filter(
    (row) => companyIdOf(row.company_id) === CN_COMPANY_ID && row.sale_ok === true,
  );
  const ids = [
    ...new Set(
      rows.flatMap((row) => (Array.isArray(row.public_categ_ids) ? row.public_categ_ids : [])).filter(
        (id) => typeof id === "number" && id > 0,
      ),
    ),
  ];
  let categories: CnPublicCategoryRow[] = [];
  if (ids.length) {
    try {
      categories =
        (await cnOdooCall<CnPublicCategoryRow[]>("product.public.category", "read", {
          ids,
          fields: ["id", "name"],
        })) || [];
    } catch {
      categories = [];
    }
  }
  return { products: rows, categories };
}

type PartnerRow = { id: number; name: string; email: string | false; phone?: string | false; company_id: Many2one };

/** Contact tag every website sign-up carries in Odoo, so the client list can be filtered and exported. */
export const CN_SIGNUP_TAG = "Website sign-up";

async function signupTagId(): Promise<number | null> {
  try {
    const found = await cnOdooCall<Array<{ id: number }>>("res.partner.category", "search_read", { domain: [["name", "=", CN_SIGNUP_TAG]], fields: ["id"], limit: 1 });
    if (found?.[0]?.id) return found[0].id;
    return firstRecordId(await cnOdooCall<number | number[]>("res.partner.category", "create", { vals_list: [{ name: CN_SIGNUP_TAG }] }));
  } catch {
    return null;
  }
}

export async function findOrCreateCnPartner(input: {
  name: string;
  email: string;
  phone?: string;
  /** Website sign-up: also store the city and tag the contact. */
  city?: string;
  signup?: boolean;
}): Promise<{ id: number; created: boolean; complete: boolean }> {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new CnOdooError(400, "INVALID_EMAIL", "A valid customer email is required.");
  }
  const existing = await cnOdooCall<PartnerRow[]>("res.partner", "search_read", {
    domain: [
      ["email", "=ilike", email],
      ["company_id", "=", CN_COMPANY_ID],
    ],
    fields: ["id", "name", "email", "company_id", "phone", "city"],
    limit: 1,
  });
  const tag = input.signup ? await signupTagId() : null;
  if (existing?.[0]?.id) {
    if (companyIdOf(existing[0].company_id) !== CN_COMPANY_ID) {
      throw new CnOdooError(409, "PARTNER_COMPANY_MISMATCH", "Partner is not Custom Nation.");
    }
    // Fill in what the sign-up adds without overwriting what staff already keep in Odoo.
    const row = existing[0] as PartnerRow & { phone?: string | false; city?: string | false };
    const vals: Record<string, unknown> = {};
    if (input.phone?.trim() && !row.phone) vals.phone = input.phone.trim();
    if (input.city?.trim() && !row.city) vals.city = input.city.trim();
    if (tag) vals.category_id = [[4, tag]];
    let complete = !input.signup || tag !== null;
    if (Object.keys(vals).length) {
      try {
        await cnOdooCall("res.partner", "write", { ids: [existing[0].id], vals });
      } catch {
        complete = false;
        console.error("[odoo] partner sign-up details not updated");
      }
    }
    // complete=false: the caller should not mark the client as synced, so the fill and tag are retried next time.
    return { id: existing[0].id, created: false, complete };
  }
  const created = await cnOdooCall<number | number[]>("res.partner", "create", {
    vals_list: [
      {
        name: input.name.trim() || email,
        email,
        phone: input.phone?.trim() || false,
        ...(input.city?.trim() ? { city: input.city.trim() } : {}),
        ...(tag ? { category_id: [[6, 0, [tag]]] } : {}),
        company_id: CN_COMPANY_ID,
        type: "contact",
      },
    ],
  });
  const partnerId = firstRecordId(created);
  if (!partnerId) {
    throw new CnOdooError(502, "PARTNER_CREATE_FAILED", "Could not create customer.");
  }
  return { id: partnerId, created: true, complete: !input.signup || tag !== null };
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

/** Store a WhatsApp-confirmed number on the client's Odoo contact (company 2 only). */
export async function setCnPartnerPhone(partnerId: number, phone: string): Promise<void> {
  const rows = await cnOdooCall<PartnerRow[]>("res.partner", "read", { ids: [partnerId], fields: ["id", "company_id"] });
  if (!rows?.[0] || companyIdOf(rows[0].company_id) !== CN_COMPANY_ID) {
    throw new CnOdooError(409, "PARTNER_COMPANY_MISMATCH", "Partner is not Custom Nation.");
  }
  await cnOdooCall("res.partner", "write", { ids: [partnerId], vals: { phone } });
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

/** Company-2 sellable products whose name contains `term` (for the build matcher). */
async function cnProductsNamed(term: string): Promise<CatalogueProduct[]> {
  const rows = await cnOdooCall<Array<{ id: number; name: string; default_code: string | false; company_id: Many2one }>>(
    "product.product",
    "search_read",
    {
      domain: [
        ["company_id", "=", CN_COMPANY_ID],
        ["sale_ok", "=", true],
        ["name", "ilike", term],
      ],
      fields: ["id", "name", "default_code", "company_id"],
      limit: 400,
    },
  );
  return (rows || []).filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID);
}

/**
 * One quotation line per part: rifle builds via the build matcher, coded shop lines by product code.
 * Returns null when there is nothing to split (falls back to the single-line behaviour).
 */
async function buildOrderLines(
  buildJson: string | undefined,
  lines: Array<{ name?: string; code?: string; qty?: number }>,
): Promise<{ commands: unknown[]; allMatched: boolean } | null> {
  const queries = buildPartQueries(buildJson);
  if (queries.length) {
    const matches: PartMatch[] = [];
    const cache = new Map<string, CatalogueProduct[]>();
    for (const query of queries) {
      if (!query.terms.length) {
        matches.push(matchPart(query, []));
        continue;
      }
      const first = query.terms[0].trim();
      if (!cache.has(first)) cache.set(first, await cnProductsNamed(first));
      matches.push(matchPart(query, cache.get(first) || []));
    }
    return { commands: orderLineCommands(matches), allMatched: matches.every((m) => m.status === "matched") };
  }
  const coded = lines.filter((line) => String(line.code || "").trim());
  if (coded.length < 2) return null;
  const codes = [...new Set(coded.map((line) => String(line.code).trim()))];
  const found = await cnOdooCall<Array<{ id: number; name: string; default_code: string | false; company_id: Many2one }>>(
    "product.product",
    "search_read",
    { domain: [["default_code", "in", codes], ["company_id", "=", CN_COMPANY_ID]], fields: ["id", "name", "default_code", "company_id"], limit: codes.length },
  );
  const byCode = new Map((found || []).filter((row) => companyIdOf(row.company_id) === CN_COMPANY_ID).map((row) => [String(row.default_code), row]));
  const commands = coded.map((line) => {
    const product = byCode.get(String(line.code).trim());
    return product
      ? [0, 0, { product_id: product.id, name: product.name, product_uom_qty: line.qty && line.qty > 0 ? line.qty : 1, tax_ids: [[6, 0, []]] }]
      : [0, 0, { display_type: "line_note", name: `${line.name || line.code}\nNo Odoo product with code ${line.code}: add it and price this line.` }];
  });
  return { commands, allMatched: coded.every((line) => byCode.has(String(line.code).trim())) };
}

export async function createCnSalesQuotation(input: {
  name: string;
  email: string;
  phone?: string;
  lines?: Array<{ name?: string; code?: string; qty?: number }>;
  message?: string;
  clientOrderRef?: string;
  markSent?: boolean;
  /** Rifle builder selection; when present every part becomes its own quotation line. */
  buildJson?: string;
}): Promise<{
  saleOrderId: number;
  state: string;
  companyId: number;
  productMatched: boolean;
  partnerId: number;
  partnerCreated: boolean;
  opportunityId?: number;
  opportunityCreated?: boolean;
  activityId?: number | null;
  opportunityLinked?: boolean;
}> {
  await assertCustomNationCompany();
  if (input.markSent) {
    throw new CnOdooError(
      400,
      "MARK_SENT_LOCKED",
      "Quotes stay on-site until the client is registered and signed in. markSent is refused.",
    );
  }

  const partner = await findOrCreateCnPartner({
    name: input.name,
    email: input.email,
    phone: input.phone,
  });
  const lines = input.lines || [];
  const partLines = await buildOrderLines(input.buildJson, lines);
  const resolved = partLines
    ? { productId: null as number | null, templateId: null, matched: partLines.allMatched, label: "" }
    : await resolveCnProduct(lines);
  const noteParts = [
    input.message?.trim() || "",
    lines.length
      ? "Matrix selection:\n" + lines.map((l) => `- ${l.code ? `[${l.code}] ` : ""}${l.name || "line"}`).join("\n")
      : "",
    partLines && !partLines.allMatched
      ? "Some parts have no single Odoo product yet. They are note lines on this quotation: add or choose the product and price them."
      : "",
    !partLines && !resolved.matched && resolved.productId
      ? "Product identity was approximate — staff must confirm matrix attributes on the quotation."
      : "",
    !partLines && !resolved.productId
      ? "No Custom Nation product.product matched yet — quotation opened for staff to attach matrix lines."
      : "",
  ].filter(Boolean);

  const orderVals: Record<string, unknown> = {
    partner_id: partner.id,
    company_id: CN_COMPANY_ID,
    client_order_ref: input.clientOrderRef || false,
    note: noteParts.join("\n\n") || false,
  };

  if (partLines) {
    orderVals.order_line = partLines.commands;
  } else if (resolved.productId) {
    orderVals.order_line = [
      [
        0,
        0,
        {
          product_id: resolved.productId,
          name: resolved.label || "Custom Nation build",
          product_uom_qty: lines[0]?.qty && lines[0].qty > 0 ? lines[0].qty : 1,
          // VAT is already in landed/sales prices. Do not add exclusive sale tax (Odoo 20 field is tax_ids).
          tax_ids: [[6, 0, []]],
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

  // Product onchange can put company default sale tax back on the line. Force empty for company 2.
  await clearCnQuotationLineTaxes(saleOrderId);

  const state = row.state || "draft";
  // Jonathan lock: quotes stay on-site until client registered+signed-in. Never mark sent.
  if (input.markSent) {
    throw new CnOdooError(
      400,
      "MARK_SENT_LOCKED",
      "Quotes stay on-site until the client is registered and signed in. markSent is refused.",
    );
  }

  // Send→Books only. CRM failure must not unwind the sale.order. Does not invoice or confirm.
  let opportunityId: number | undefined;
  let opportunityCreated: boolean | undefined;
  let activityId: number | null | undefined;
  let opportunityLinked: boolean | undefined;
  try {
    const crm = await ensureCnCrmOpportunityFromSaleOrder({
      saleOrderId,
      partnerId: partner.id,
      partnerName: input.name,
      email: input.email,
      phone: input.phone,
      clientOrderRef: input.clientOrderRef,
      note: noteParts.join("\n\n") || undefined,
    });
    opportunityId = crm.opportunityId;
    opportunityCreated = crm.created;
    activityId = crm.activityId;
    opportunityLinked = crm.opportunityLinked;
  } catch {
    console.error("[cn-odoo] CRM opportunity ensure soft-failed after sale.order create");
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
    opportunityLinked,
  };
}


/** Custom Nation prices are VAT-inclusive. Quotation/order lines must not carry exclusive customer tax. */
async function clearCnQuotationLineTaxes(saleOrderId: number): Promise<void> {
  const lines = await cnOdooCall<Array<{ id: number; tax_ids?: number[] }>>("sale.order.line", "search_read", {
    domain: [["order_id", "=", saleOrderId]],
    fields: ["id", "tax_ids"],
    limit: 80,
  });
  const ids = (lines || []).filter((line) => (line.tax_ids || []).length > 0).map((line) => line.id);
  if (!ids.length) return;
  await cnOdooCall("sale.order.line", "write", {
    ids,
    vals: { tax_ids: [[6, 0, []]] },
  });
}

async function cnSaleOrderHasOpportunityField(): Promise<boolean> {
  try {
    const meta = await cnOdooCall<Record<string, unknown>>("sale.order", "fields_get", {
      attributes: ["string", "type"],
    });
    return Boolean(meta && typeof meta === "object" && "opportunity_id" in meta);
  } catch {
    return false;
  }
}

async function cnLeadHasTypeField(): Promise<boolean> {
  try {
    const meta = await cnOdooCall<Record<string, unknown>>("crm.lead", "fields_get", {
      attributes: ["string", "type"],
    });
    return Boolean(meta && typeof meta === "object" && "type" in meta);
  } catch {
    return false;
  }
}

async function resolveCnActivityTypeId(prefer: Array<"call" | "todo" | "email"> = ["call", "todo"]): Promise<number | null> {
  try {
    const rows = await cnOdooCall<Array<{ id: number; name: string; category?: string }>>("mail.activity.type", "search_read", {
      domain: [],
      fields: ["id", "name", "category"],
      limit: 40,
    });
    const list = rows || [];
    for (const want of prefer) {
      const hit = list.find((r) => {
        const name = String(r.name || "").toLowerCase();
        const cat = String(r.category || "").toLowerCase();
        if (want === "call") return cat === "phonecall" || /call|phone/.test(name);
        if (want === "todo") return cat === "default" || /to-?do|todo|task|follow/.test(name);
        if (want === "email") return cat === "email" || /email|mail/.test(name);
        return false;
      });
      if (hit?.id) return hit.id;
    }
    return list[0]?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * After Send→Books (sale.order create, company 2): ensure a CRM opportunity + one follow-up activity.
 * Soft-links sale.order.opportunity_id when the field exists. Never touches company 1 or 3.
 */
export async function ensureCnCrmOpportunityFromSaleOrder(input: {
  saleOrderId: number;
  partnerId: number;
  partnerName: string;
  email: string;
  phone?: string;
  clientOrderRef?: string;
  note?: string;
}): Promise<{
  opportunityId: number;
  created: boolean;
  activityId: number | null;
  opportunityLinked: boolean;
}> {
  await assertCustomNationCompany();

  const hasType = await cnLeadHasTypeField();
  const openDomain: unknown[] = [
    ["partner_id", "=", input.partnerId],
    ["company_id", "=", CN_COMPANY_ID],
    ["active", "=", true],
  ];
  if (hasType) openDomain.push(["type", "=", "opportunity"]);

  let existing: Array<{ id: number; company_id: [number, string] | false; type?: string }> = [];
  try {
    existing = await cnOdooCall("crm.lead", "search_read", {
      domain: openDomain,
      fields: ["id", "company_id", "type", "active", "probability"],
      limit: 5,
      order: "write_date desc",
    });
  } catch {
    existing = await cnOdooCall("crm.lead", "search_read", {
      domain: [
        ["partner_id", "=", input.partnerId],
        ["company_id", "=", CN_COMPANY_ID],
      ],
      fields: ["id", "company_id"],
      limit: 1,
    });
  }

  const reuse = (existing || []).find((row) => Array.isArray(row.company_id) && row.company_id[0] === CN_COMPANY_ID);

  let opportunityId: number;
  let created = false;
  if (reuse?.id) {
    opportunityId = reuse.id;
  } else {
    const oppName = (input.clientOrderRef && String(input.clientOrderRef).trim()) || `CN quote #${input.saleOrderId}`;
    const vals: Record<string, unknown> = {
      name: oppName,
      partner_id: input.partnerId,
      email_from: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || false,
      description: input.note?.trim() || false,
      company_id: CN_COMPANY_ID,
    };
    if (hasType) vals.type = "opportunity";

    const createdRaw = await cnOdooCall<number | number[]>("crm.lead", "create", {
      vals_list: [vals],
    });
    opportunityId = Array.isArray(createdRaw) ? Number(createdRaw[0]) : Number(createdRaw);
    if (!opportunityId) {
      throw new CnOdooError(502, "CRM_OPPORTUNITY_CREATE_FAILED", "Could not create CRM opportunity.");
    }
    created = true;

    const checked = await cnOdooCall<Array<{ id: number; company_id: [number, string] | false }>>("crm.lead", "read", {
      ids: [opportunityId],
      fields: ["id", "company_id"],
    });
    const lead = checked?.[0];
    if (!lead || !Array.isArray(lead.company_id) || lead.company_id[0] !== CN_COMPANY_ID) {
      throw new CnOdooError(500, "CRM_COMPANY_MISMATCH", "Created opportunity failed company check.");
    }
  }

  let opportunityLinked = false;
  try {
    if (await cnSaleOrderHasOpportunityField()) {
      await cnOdooCall("sale.order", "write", {
        ids: [input.saleOrderId],
        vals: { opportunity_id: opportunityId },
      });
      opportunityLinked = true;
    }
  } catch {
    opportunityLinked = false;
  }

  let activityId: number | null = null;
  try {
    const activityTypeId = await resolveCnActivityTypeId(["call", "todo"]);
    const due = new Date();
    due.setUTCDate(due.getUTCDate() + 2);
    const activityVals: Record<string, unknown> = {
      res_model: "crm.lead",
      res_id: opportunityId,
      summary: "Follow up Custom Nation quote",
      note: `Follow up sale.order id ${input.saleOrderId} (Custom Nation).`,
      date_deadline: due.toISOString().slice(0, 10),
    };
    if (activityTypeId) activityVals.activity_type_id = activityTypeId;
    if (await cnModelHasCompany("mail.activity")) activityVals.company_id = CN_COMPANY_ID;
    const actRaw = await cnOdooCall<number | number[]>("mail.activity", "create", {
      vals_list: [activityVals],
    });
    const aid = Array.isArray(actRaw) ? Number(actRaw[0]) : Number(actRaw);
    activityId = aid || null;
  } catch {
    activityId = null;
  }

  return { opportunityId, created, activityId, opportunityLinked };
}

async function cnModelHasCompany(model: string): Promise<boolean> {
  try {
    const meta = await cnOdooCall<Record<string, unknown>>(model, "fields_get", {
      attributes: ["string", "type"],
    });
    return Boolean(meta && typeof meta === "object" && "company_id" in meta);
  } catch {
    return false;
  }
}

/** Website enquiry → crm.lead on Custom Nation (company 2), linked to the contact. */
export async function createCnCrmLead(input: {
  title: string;
  contactName: string;
  email: string;
  phone?: string;
  description?: string;
}): Promise<{ id: number; partnerId: number | null }> {
  let partnerId: number | null = null;
  try {
    partnerId = (await findOrCreateCnPartner({ name: input.contactName, email: input.email, phone: input.phone })).id;
  } catch {
    partnerId = null;
  }
  const created = await cnOdooCall<number | number[]>("crm.lead", "create", {
    vals_list: [
      {
        name: input.title.slice(0, 200),
        contact_name: input.contactName.slice(0, 120),
        email_from: input.email,
        phone: input.phone || false,
        description: (input.description || "").slice(0, 5000),
        company_id: CN_COMPANY_ID,
        ...(partnerId ? { partner_id: partnerId } : {}),
      },
    ],
  });
  const id = firstRecordId(created);
  if (!id) throw new CnOdooError(502, "LEAD_CREATE_FAILED", "Could not create the CRM lead.");
  return { id, partnerId };
}

/** Odoo apps that matter for automating Custom Nation, and whether each is installed. */
export const CN_ODOO_APPS: Array<{ module: string; name: string; use: string }> = [
  { module: "crm", name: "CRM", use: "Leads from website enquiries, opportunities from quotes" },
  { module: "sale_management", name: "Sales", use: "Quotations and orders from Send to Odoo" },
  { module: "account", name: "Invoicing", use: "Invoices raised when a client accepts" },
  { module: "mass_mailing", name: "Email Marketing", use: "Newsletter list and campaigns" },
  { module: "marketing_automation", name: "Marketing Automation", use: "Drip emails after sign-up or enquiry" },
  { module: "sms", name: "SMS", use: "Could send sign-in codes and order updates by SMS" },
  { module: "whatsapp", name: "WhatsApp", use: "Could send order updates on WhatsApp" },
  { module: "base_automation", name: "Automation rules", use: "Server-side rules (e.g. follow-up activities)" },
  { module: "helpdesk", name: "Helpdesk", use: "Could hold client messages as tickets" },
  { module: "documents", name: "Documents", use: "Could store client ID / competency files securely" },
  { module: "sign", name: "Sign", use: "Could e-sign quotations and import paperwork" },
  { module: "website_sale", name: "eCommerce", use: "Product catalogue the site reads prices from" },
  { module: "purchase", name: "Purchase", use: "USA purchase orders" },
  { module: "stock", name: "Inventory", use: "Stock and serial numbers" },
];

export async function listCnOdooApps(): Promise<Array<{ module: string; name: string; use: string; installed: boolean | null }>> {
  let installed: Set<string> | null = null;
  try {
    const rows = await cnOdooCall<Array<{ name: string; state: string }>>("ir.module.module", "search_read", {
      domain: [["name", "in", CN_ODOO_APPS.map((app) => app.module)]],
      fields: ["name", "state"],
      limit: 100,
    });
    installed = new Set((rows || []).filter((row) => row.state === "installed").map((row) => row.name));
  } catch {
    installed = null;
  }
  return CN_ODOO_APPS.map((app) => ({ ...app, installed: installed ? installed.has(app.module) : null }));
}

export type CnCrmPartnerRow = {
  id: number;
  name: string;
  email: string;
  phone: string;
  companyId: number;
};

export type CnCrmOpportunityRow = {
  id: number;
  name: string;
  partnerId: number | null;
  partnerName: string;
  email: string;
  phone: string;
  stage: string;
  probability: number | null;
  type: string;
  companyId: number;
  active: boolean;
};

export type CnCrmActivityRow = {
  id: number;
  summary: string;
  note: string;
  resModel: string;
  resId: number;
  dateDeadline: string;
  activityType: string;
  state: string;
  companyId: number;
};

/** Staff list: res.partner company 2 only. */
export async function listCnCrmPartners(limit = 100, query = ""): Promise<CnCrmPartnerRow[]> {
  await assertCustomNationCompany();
  const q = query.trim().slice(0, 80);
  const search: unknown[] = q ? ["|", "|", ["name", "ilike", q], ["email", "ilike", q], ["phone", "ilike", q]] : [];
  const rows = await cnOdooCall<
    Array<{
      id: number;
      name: string;
      email: string | false;
      phone: string | false;
      company_id: [number, string] | false;
    }>
  >("res.partner", "search_read", {
    domain: [["company_id", "=", CN_COMPANY_ID], ...search],
    fields: ["id", "name", "email", "phone", "company_id"],
    limit,
    order: "name asc",
  });
  return (rows || [])
    .filter((row) => Array.isArray(row.company_id) && row.company_id[0] === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email || "",
      phone: row.phone || "",
      companyId: CN_COMPANY_ID,
    }));
}

/** Staff list: crm.lead opportunities, company 2 only. */
export async function listCnCrmOpportunities(
  limit = 100,
  filters: { stage?: string; partnerId?: number | null } = {},
): Promise<CnCrmOpportunityRow[]> {
  await assertCustomNationCompany();
  const hasType = await cnLeadHasTypeField();
  const domain: unknown[] = [
    ["company_id", "=", CN_COMPANY_ID],
    ["active", "=", true],
  ];
  const stage = String(filters.stage || "").trim().slice(0, 80);
  if (stage) domain.push(["stage_id.name", "ilike", stage]);
  if (filters.partnerId && Number.isInteger(filters.partnerId) && filters.partnerId > 0) domain.push(["partner_id", "=", filters.partnerId]);
  if (hasType) domain.push(["type", "=", "opportunity"]);

  const fields = ["id", "name", "partner_id", "email_from", "phone", "stage_id", "probability", "company_id", "active"];
  if (hasType) fields.push("type");
  const rows = await cnOdooCall<
    Array<{
      id: number;
      name: string;
      partner_id: [number, string] | false;
      email_from: string | false;
      phone: string | false;
      stage_id: [number, string] | false;
      probability: number | false;
      type?: string | false;
      company_id: [number, string] | false;
      active: boolean;
    }>
  >("crm.lead", "search_read", {
    domain,
    fields,
    limit,
    order: "write_date desc",
  });

  return (rows || [])
    .filter((row) => Array.isArray(row.company_id) && row.company_id[0] === CN_COMPANY_ID)
    .map((row) => ({
      id: row.id,
      name: row.name,
      partnerId: Array.isArray(row.partner_id) ? row.partner_id[0] : null,
      partnerName: Array.isArray(row.partner_id) ? row.partner_id[1] : "",
      email: row.email_from || "",
      phone: row.phone || "",
      stage: Array.isArray(row.stage_id) ? row.stage_id[1] : "",
      probability: typeof row.probability === "number" ? row.probability : null,
      type: row.type || (hasType ? "opportunity" : "lead"),
      companyId: CN_COMPANY_ID,
      active: Boolean(row.active),
    }));
}

/** Staff list: mail.activity on company-2 CRM leads (company-2-first; no mixed crm.lead.read). */
export async function listCnCrmActivities(limit = 100): Promise<CnCrmActivityRow[]> {
  await assertCustomNationCompany();

  // Company-2 first: only load lead ids we are allowed to see under allowed_company_ids:[2].
  // Avoids ODOO_HTTP_403 from crm.lead.read on mixed-company activity res_ids.
  const company2Leads = await cnOdooCall<Array<{ id: number }>>("crm.lead", "search_read", {
    domain: [["company_id", "=", CN_COMPANY_ID]],
    fields: ["id"],
    limit: 500,
  });
  const leadIds = (company2Leads || []).map((r) => r.id).filter(Boolean);
  if (!leadIds.length) return [];

  const rows = await cnOdooCall<
    Array<{
      id: number;
      summary: string;
      note: string | false;
      res_model: string;
      res_id: number;
      date_deadline: string | false;
      activity_type_id: [number, string] | false;
      state?: string;
    }>
  >("mail.activity", "search_read", {
    domain: [
      ["res_model", "=", "crm.lead"],
      ["res_id", "in", leadIds],
    ],
    fields: ["id", "summary", "note", "res_model", "res_id", "date_deadline", "activity_type_id", "state"],
    limit,
    order: "date_deadline asc",
  });

  return (rows || []).map((row) => ({
    id: row.id,
    summary: row.summary || "",
    note: typeof row.note === "string" ? row.note.replace(/https?:\/\/[^\s<]*odoo\.com[^\s<]*/gi, "") : "",
    resModel: row.res_model,
    resId: row.res_id,
    dateDeadline: row.date_deadline || "",
    activityType: Array.isArray(row.activity_type_id) ? row.activity_type_id[1] : "",
    state: row.state || "",
    companyId: CN_COMPANY_ID,
  }));
}


function collectInvoiceIds(value: unknown): number[] {
  if (value == null || value === false || value === true) return [];
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return [value];
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = Number(value);
    return parsed > 0 ? [parsed] : [];
  }
  if (Array.isArray(value)) {
    const out: number[] = [];
    for (const item of value) out.push(...collectInvoiceIds(item));
    return [...new Set(out)];
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("res_id" in obj && obj.res_id) return collectInvoiceIds(obj.res_id);
    if ("res_ids" in obj) return collectInvoiceIds(obj.res_ids);
    if (Array.isArray(obj.domain)) {
      for (const clause of obj.domain as unknown[]) {
        if (Array.isArray(clause) && clause[0] === "id" && clause[1] === "in") {
          return collectInvoiceIds(clause[2]);
        }
      }
    }
  }
  return [];
}

async function refreshSaleOrderInvoiceIds(saleOrderId: number): Promise<number[]> {
  const refresh = await cnOdooCall<Array<{ invoice_ids?: number[]; company_id: [number, string] }>>("sale.order", "read", {
    ids: [saleOrderId],
    fields: ["invoice_ids", "company_id"],
  });
  const refreshed = refresh?.[0];
  if (!refreshed || !Array.isArray(refreshed.company_id) || refreshed.company_id[0] !== CN_COMPANY_ID) {
    throw new CnOdooError(500, "SALE_COMPANY_MISMATCH", "Sale order failed company check.");
  }
  return (refreshed.invoice_ids || []).map(Number).filter(Boolean);
}

/** Optional first create try — private method with UI-like kwargs. Errors fall through to wizard. */
async function tryCreateInvoicesPrivate(saleOrderId: number): Promise<number[]> {
  try {
    const result = await cnOdooCall<unknown>("sale.order", "_create_invoices", {
      ids: [saleOrderId],
      grouped: false,
      final: true,
    });
    const ids = collectInvoiceIds(result);
    if (ids.length) return ids;
    return await refreshSaleOrderInvoiceIds(saleOrderId);
  } catch (error) {
    if (error instanceof CnOdooError && error.code === "COMPANY_WRITE_BLOCKED") throw error;
    return [];
  }
}

/** Match Books UI: Regular invoice wizard (advance_payment_method=delivered). */
async function tryCreateInvoicesAdvanceWizard(saleOrderId: number): Promise<number[]> {
  const wizardContext = {
    active_model: "sale.order",
    active_id: saleOrderId,
    active_ids: [saleOrderId],
  };

  async function createWizard(withSaleOrderIds: boolean): Promise<number | null> {
    const vals: Record<string, unknown> = { advance_payment_method: "delivered" };
    if (withSaleOrderIds) {
      vals.sale_order_ids = [[6, 0, [saleOrderId]]];
    }
    const created = await cnOdooCall<unknown>(
      "sale.advance.payment.inv",
      "create",
      { vals_list: [vals] },
      wizardContext,
    );
    return firstRecordId(created);
  }

  let wizardId: number | null = null;
  try {
    wizardId = await createWizard(true);
  } catch (error) {
    if (error instanceof CnOdooError && error.code === "COMPANY_WRITE_BLOCKED") throw error;
    try {
      wizardId = await createWizard(false);
    } catch (inner) {
      if (inner instanceof CnOdooError && inner.code === "COMPANY_WRITE_BLOCKED") throw inner;
      return [];
    }
  }
  if (!wizardId) return [];

  try {
    const result = await cnOdooCall<unknown>(
      "sale.advance.payment.inv",
      "create_invoices",
      { ids: [wizardId] },
      wizardContext,
    );
    const ids = collectInvoiceIds(result);
    if (ids.length) return ids;
  } catch (error) {
    if (error instanceof CnOdooError && error.code === "COMPANY_WRITE_BLOCKED") throw error;
  }
  return await refreshSaleOrderInvoiceIds(saleOrderId);
}

/**
 * Invoice only after an explicit accept signal. The route must pass accepted:true before calling this.
 * A draft or sent Custom Nation order is confirmed here, then invoiced. Quote create never confirms.
 */
export async function ensureCnInvoiceAfterAccept(input: {
  saleOrderId: number;
  partnerId: number;
}): Promise<{
  saleOrderId: number;
  invoiceId: number | null;
  invoiceIds: number[];
  saleState: string;
  invoiceStates: string[];
  created: boolean;
  companyId: number;
}> {
  await assertCustomNationCompany();

  const orders = await cnOdooCall<
    Array<{
      id: number;
      partner_id: [number, string];
      company_id: [number, string];
      state: string;
      invoice_ids?: number[];
    }>
  >("sale.order", "read", {
    ids: [input.saleOrderId],
    fields: ["id", "partner_id", "company_id", "state", "invoice_ids"],
  });
  const order = orders?.[0];
  if (!order || !Array.isArray(order.company_id) || order.company_id[0] !== CN_COMPANY_ID) {
    throw new CnOdooError(404, "SALE_NOT_CN", "Sale order is not Custom Nation company 2.");
  }
  if (!Array.isArray(order.partner_id) || order.partner_id[0] !== input.partnerId) {
    throw new CnOdooError(409, "PARTNER_MISMATCH", "Partner does not match the sale order.");
  }

  let saleState = order.state || "draft";
  if (saleState === "draft" || saleState === "sent") {
    try {
      await cnOdooCall("sale.order", "action_confirm", { ids: [input.saleOrderId] });
      const again = await cnOdooCall<Array<{ state: string; company_id: [number, string] }>>("sale.order", "read", {
        ids: [input.saleOrderId],
        fields: ["state", "company_id"],
      });
      const confirmed = again?.[0];
      if (!confirmed || !Array.isArray(confirmed.company_id) || confirmed.company_id[0] !== CN_COMPANY_ID) {
        throw new CnOdooError(500, "SALE_COMPANY_MISMATCH", "Confirmed sale order failed company check.");
      }
      saleState = confirmed.state || "sale";
    } catch (error) {
      if (error instanceof CnOdooError && (error.code === "SALE_COMPANY_MISMATCH" || error.code === "COMPANY_WRITE_BLOCKED")) {
        throw error;
      }
      throw new CnOdooError(502, "SALE_CONFIRM_FAILED", "Could not confirm sale order after accept.");
    }
  }

  let invoiceIds = Array.isArray(order.invoice_ids) ? order.invoice_ids.map(Number).filter(Boolean) : [];
  let created = false;

  if (!invoiceIds.length) {
    // H2 fix: prefer kwargs on _create_invoices, then sale.advance.payment.inv (UI Regular invoice).
    // Never soft-null — throw INVOICE_CREATE_FAILED when invoicing is required.
    invoiceIds = await tryCreateInvoicesPrivate(input.saleOrderId);
    if (!invoiceIds.length) {
      invoiceIds = await tryCreateInvoicesAdvanceWizard(input.saleOrderId);
    }
    if (!invoiceIds.length) {
      invoiceIds = await refreshSaleOrderInvoiceIds(input.saleOrderId);
    }
    created = invoiceIds.length > 0;
    if (!invoiceIds.length) {
      console.error("[odoo-cn] invoice create failed after accept (no company-2 invoice_ids)");
      throw new CnOdooError(502, "INVOICE_CREATE_FAILED", "Could not create the Books invoice after accept.");
    }
  }

  let invoiceStates: string[] = [];
  if (invoiceIds.length) {
    const invoices = await cnOdooCall<Array<{ id: number; company_id: [number, string] | false; state: string }>>(
      "account.move",
      "read",
      {
        ids: invoiceIds,
        fields: ["id", "company_id", "state", "move_type"],
      },
    );
    const cnOnly = (invoices || []).filter((inv) => Array.isArray(inv.company_id) && inv.company_id[0] === CN_COMPANY_ID);
    if (!cnOnly.length) {
      throw new CnOdooError(500, "INVOICE_COMPANY_MISMATCH", "Invoice failed Custom Nation company check.");
    }
    invoiceIds = cnOnly.map((inv) => inv.id);
    invoiceStates = cnOnly.map((inv) => inv.state || "");

    let postFailed = false;
    for (const inv of cnOnly) {
      if (inv.state === "draft") {
        try {
          await cnOdooCall("account.move", "action_post", { ids: [inv.id] });
        } catch {
          postFailed = true;
        }
      }
    }
    const posted = await cnOdooCall<Array<{ id: number; state: string; company_id: [number, string] | false }>>(
      "account.move",
      "read",
      {
        ids: invoiceIds,
        fields: ["id", "state", "company_id"],
      },
    );
    const stillCn = (posted || []).filter((inv) => Array.isArray(inv.company_id) && inv.company_id[0] === CN_COMPANY_ID);
    if (stillCn.length !== invoiceIds.length) {
      throw new CnOdooError(500, "INVOICE_COMPANY_MISMATCH", "Invoice failed Custom Nation company check.");
    }
    invoiceStates = stillCn.map((inv) => inv.state || "");
    // Our Worker must not report success while the move is still draft.
    if (postFailed || invoiceStates.some((state) => !state || state === "draft")) {
      console.error("[odoo-cn] invoice stayed draft after accept");
      throw new CnOdooError(502, "INVOICE_POST_FAILED", "Invoice stayed draft. The quote was not accepted.");
    }
  }

  if (!invoiceIds.length) {
    console.error("[odoo-cn] invoice missing after accept (fail-closed)");
    throw new CnOdooError(502, "INVOICE_CREATE_FAILED", "Could not create the Books invoice after accept.");
  }

  return {
    saleOrderId: input.saleOrderId,
    invoiceId: invoiceIds[0],
    invoiceIds,
    saleState,
    invoiceStates,
    created,
    companyId: CN_COMPANY_ID,
  };
}

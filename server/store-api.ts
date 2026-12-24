/**
 * The store API (milestone 1, 25 Nov 2026). D1 tables from migrations/cms/0012_store_products.sql.
 *
 *   GET  /api/store/products          active products + the store settings (hero, intro)
 *   GET  /api/store/products/<slug>   one active product (?preview=1 lets staff open a draft)
 *   GET  /api/store/admin             staff: every product, drafts included, + settings
 *   POST /api/store/admin             staff: { action: create | update | publish | unpublish | delete
 *                                             | reorder | attach-image | copy-options | settings, ... }
 *
 * While /store is in STAFF_PREVIEW_ONLY the public reads answer 404 to anyone without a staff
 * session, exactly like the pages. Staff writes are also origin-checked by scripts/staff-access.mjs.
 * Audit trail: updated_by on every row. No cloudflare:workers import here, so the Vite dev mirror
 * and the tests can run it against a SQLite double.
 */
import { isStaffPreviewOnlyPath } from "../src/lib/coming-soon-gate";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms";
import {
  answerFor,
  cleanPicks,
  decidingMenus,
  described,
  leastAdd,
  lineKey,
  menusProblem,
  NO_OPTIONS,
  OPTION_LIMITS,
  picksKey,
  versionFor,
  type StoreMenu,
  type StoreOnly,
  type StoreOptions,
  type StorePicks,
} from "../src/lib/store-choices";
import { createOrderRecord, readOperationsSettings } from "./operations-store";
import {
  bannedStoreCopy,
  byFeatured,
  isSafeStoreImage,
  isStoreShelf,
  isStoreSlug,
  STORE_DEFAULT_SETTINGS,
  STORE_LIMITS,
  storeNeedsApproval,
  type StoreImage,
  type StoreProduct,
  type StoreSettings,
  type StoreShelfSlug,
  type StoreSpec,
} from "../src/lib/store";

export type StoreStaff = { email: string; name?: string } | null;
export type StoreClient = { id: string; name: string; email: string; phone?: string } | null;
/** Fixed-window limiter (server/rate-limit.ts `hit` on the Worker). Throws a 429-status error when over. */
export type StoreLimiter = (key: string, limit: number, windowSeconds: number) => Promise<void>;

export type StoreApiContext = {
  db: D1Database;
  staff: StoreStaff;
  client?: StoreClient;
  sessionKey?: string;
  limit?: StoreLimiter;
  /** Connection key for the public read limit (an IP; hashed by the limiter). */
  clientKey?: string;
  /** Defaults to the live gate: true while /store is staff preview only. */
  hidden?: boolean;
  onOrderCreated?: (payload: { order: Record<string, unknown>; invoice: Record<string, unknown> | null; eft: Record<string, unknown> | null }) => Promise<void>;
};

const MAX_BODY = 256 * 1024;

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

export class StoreInputError extends Error {
  status = 400;
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "StoreInputError";
    this.field = field;
  }
}

class StoreNotFound extends Error {
  status = 404;
}

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  brand: string;
  shelf: string;
  price_cents: number | null;
  summary: string;
  description: string;
  specs_json: string;
  images_json: string;
  active: number;
  featured?: number;
  sort: number;
  created_at: string;
  updated_at: string;
  updated_by: string;
  archived_at?: string | null;
  stock_qty?: number | null;
  needs_approval?: number | null;
  options_json?: string | null;
};

type SettingsRow = { hero_image: string; hero_alt: string; hero_right: number; intro: string; updated_at: string; updated_by: string };

function parseList<T>(text: string, pick: (item: Record<string, unknown>) => T | null): T[] {
  try {
    const value = JSON.parse(text || "[]");
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => (item && typeof item === "object" && !Array.isArray(item) ? pick(item as Record<string, unknown>) : null))
      .filter((item): item is T => item !== null);
  } catch {
    return [];
  }
}

export function productFromRow(row: ProductRow, withAudit = false): StoreProduct {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    brand: row.brand,
    shelf: row.shelf as StoreShelfSlug,
    priceCents: row.price_cents === null || row.price_cents === undefined ? null : Number(row.price_cents),
    summary: row.summary,
    description: row.description,
    specs: parseList(row.specs_json, (item) =>
      typeof item.label === "string" && typeof item.value === "string" ? { label: item.label, value: item.value } : null,
    ),
    // A photo that no longer passes the same-site rule is dropped rather than rendered.
    images: parseList(row.images_json, (item) =>
      isSafeStoreImage(item.src) ? { src: item.src, alt: typeof item.alt === "string" ? item.alt : "" } : null,
    ),
    active: Number(row.active) === 1,
    featured: Number(row.featured) === 1,
    sort: Number(row.sort) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(withAudit
      ? {
          updatedBy: row.updated_by,
          stockQty: row.stock_qty ?? null,
          needsApproval: row.needs_approval === null || row.needs_approval === undefined ? null : Number(row.needs_approval) === 1,
          options: storedOptions(row),
        }
      : {}),
  };
}

function storedOptions(row: ProductRow): StoreOptions {
  if (!row.options_json) return NO_OPTIONS;
  try {
    return { ...NO_OPTIONS, ...(JSON.parse(row.options_json) as Partial<StoreOptions>) };
  } catch {
    return NO_OPTIONS;
  }
}

const hasStock = (row: ProductRow) => row.stock_qty === null || row.stock_qty === undefined || Number(row.stock_qty) > 0;

/** The options as a shopper gets them: each version with its own price and photos, never a stock figure. */
function shopperOptions(row: ProductRow, find: (id: string) => ProductRow | null | undefined): StoreOptions {
  const options = storedOptions(row);
  const priced = row.price_cents !== null && row.price_cents !== undefined;
  return {
    ...options,
    versions: options.versions.map(({ picks, productId }) => {
      const version = find(productId);
      const usable = Boolean(version && !version.archived_at && (!priced || typeof version.price_cents === "number"));
      const shown = version && usable ? productFromRow(version) : null;
      return { picks, productId, sku: shown?.slug ?? "", priceCents: shown?.priceCents ?? null, images: shown?.images ?? [], available: Boolean(version && usable && hasStock(version)) };
    }),
  };
}

/** Products sold as a version of another product have no place of their own on a shelf. */
function versionIds(rows: readonly ProductRow[]): Set<string> {
  return new Set(rows.filter((row) => Number(row.active) === 1 && !row.archived_at).flatMap((row) => storedOptions(row).versions.map((version) => version.productId).filter((id) => id !== row.id)));
}

/** A product in a list: its lowest price, and whether there is something to choose first. */
function listedProduct(row: ProductRow, find: (id: string) => ProductRow | null | undefined): StoreProduct {
  const product = productFromRow(row);
  const options = shopperOptions(row, find);
  if (!options.menus.length) return product;
  const base = product.priceCents;
  const prices = base === null ? [] : decidingMenus(options).length
    ? options.versions.flatMap((version) => (typeof version.priceCents === "number" ? [version.priceCents + (leastAdd(options.menus, version.picks) ?? 0)] : []))
    : [base + (leastAdd(options.menus) ?? 0)];
  return {
    ...product,
    choose: true,
    priceCents: prices.length ? Math.min(...prices) : base,
    from: base !== null && (new Set(prices).size > 1 || options.menus.some((menu) => menu.choices.some((choice) => choice.add_cents > 0))),
  };
}

/** One product as its page shows it, with the products offered beside it. */
export async function storeProductPage(db: D1Database, slug: string, preview = false): Promise<StoreProduct | null> {
  let rows: ProductRow[];
  try {
    rows = ((await db.prepare("SELECT * FROM store_products").all<ProductRow>()).results || []).filter((row) => !row.archived_at);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
  const byId = new Map(rows.map((row) => [row.id, row]));
  const find = (id: string) => byId.get(id);
  const versions = versionIds(rows);
  const row = rows.find((item) => item.slug === slug);
  if (!row || (!preview && (!sellable(row) || versions.has(row.id)))) return null;
  const full = (item: ProductRow): StoreProduct => ({ ...productFromRow(item), options: shopperOptions(item, find) });
  const extraProducts = storedOptions(row).extras.flatMap((id) => {
    const extra = find(id);
    return extra && sellable(extra) && !versions.has(id) ? [full(extra)] : [];
  });
  return { ...full(row), extraProducts };
}

function missingTable(error: unknown) {
  return error instanceof Error && /no such table/i.test(error.message);
}

export async function listStoreProducts(db: D1Database, { includeDrafts = false, includeArchived = false } = {}): Promise<StoreProduct[]> {
  try {
    // Drafts are read for the public list too: a version can be a draft that is only sold through its own product.
    const all = (await db.prepare("SELECT * FROM store_products ORDER BY shelf, sort, created_at DESC").all<ProductRow>()).results || [];
    const byId = new Map(all.map((row) => [row.id, row]));
    const versions = includeDrafts ? new Set<string>() : versionIds(all);
    // A row left on a shelf that no longer exists stays in D1 (staff see it) but never reaches the public pages.
    return all
      .filter((row) => (includeArchived || !row.archived_at) && (includeDrafts || (Number(row.active) === 1 && isStoreShelf(row.shelf) && !versions.has(row.id))))
      .map((row) => (includeDrafts ? productFromRow(row, true) : listedProduct(row, (id) => byId.get(id))))
      .sort(byFeatured);
  } catch (error) {
    if (missingTable(error)) return [];
    throw error;
  }
}

export async function readStoreSettings(db: D1Database): Promise<StoreSettings> {
  try {
    const row = await db.prepare("SELECT hero_image, hero_alt, hero_right, intro, updated_at, updated_by FROM store_settings WHERE id = 1").first<SettingsRow>();
    if (!row) return { ...STORE_DEFAULT_SETTINGS };
    return {
      heroImage: isSafeStoreImage(row.hero_image) ? row.hero_image : "",
      heroAlt: row.hero_alt || "",
      heroRight: row.hero_right === 1,
      intro: row.intro || STORE_DEFAULT_SETTINGS.intro,
      updatedAt: row.updated_at,
    };
  } catch (error) {
    if (missingTable(error)) return { ...STORE_DEFAULT_SETTINGS };
    throw error;
  }
}

async function productBySlug(db: D1Database, slug: string): Promise<ProductRow | null> {
  const row = await db.prepare("SELECT * FROM store_products WHERE slug = ?").bind(slug).first<ProductRow>();
  return row && !row.archived_at ? row : null;
}

async function productById(db: D1Database, id: string, includeArchived = false): Promise<ProductRow | null> {
  const row = await db.prepare("SELECT * FROM store_products WHERE id = ?").bind(id).first<ProductRow>();
  return row && (includeArchived || !row.archived_at) ? row : null;
}

// ---------- validation ----------

function text(value: unknown, field: string, label: string, max: number, { required = false, multiline = false } = {}): string {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string") throw new StoreInputError(`${label} must be text.`, field);
  let clean = value.replace(/\r\n?/g, "\n");
  // eslint-disable-next-line no-control-regex
  clean = clean.replace(multiline ? /[\u0000-\u0008\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ").trim();
  if (!multiline) clean = clean.replace(/\s+/g, " ");
  if (required && !clean) throw new StoreInputError(`Enter the ${label.toLowerCase()}.`, field);
  if (clean.length > max) throw new StoreInputError(`${label} can be up to ${max} characters.`, field);
  return clean;
}

function checkCopy(value: string, field: string, label: string) {
  if (bannedStoreCopy(value).length) {
    throw new StoreInputError(
      `${label} can't mention VAT, stock levels, licences, delivery options or "price on request" (store rules).`,
      field,
    );
  }
}

/** Rand amount (string or number) or cents → whole cents, or null for "Get Quote". */
export function parsePriceCents(body: Record<string, unknown>): number | null {
  const raw = body.priceCents !== undefined ? body.priceCents : body.priceZar;
  if (raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) return null;
  let cents: number;
  if (body.priceCents !== undefined) {
    cents = typeof raw === "number" ? raw : Number.NaN;
    if (!Number.isInteger(cents)) throw new StoreInputError("Enter the price in whole cents.", "price");
  } else {
    const value = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw.replace(/[\sR]/g, "").replace(",", ".")) : Number.NaN;
    if (!Number.isFinite(value)) throw new StoreInputError("Enter the price in rand, or leave it blank for Get Quote.", "price");
    cents = Math.round(value * 100);
  }
  if (cents < 0) throw new StoreInputError("The price can't be negative. Leave it blank for Get Quote.", "price");
  if (cents > STORE_LIMITS.maxPriceCents) throw new StoreInputError("That price is too large.", "price");
  return cents;
}

/** Units the store may sell; blank = not counted. */
function stockQty(value: unknown): number | null {
  if (value === null || value === undefined || (typeof value === "string" && !value.trim())) return null;
  const units = Number(value);
  if (!Number.isInteger(units) || units < 0 || units > STORE_LIMITS.maxStock) {
    throw new StoreInputError("Enter the units you have as a whole number, or leave it blank if you don't count them.", "stockQty");
  }
  return units;
}

function specs(value: unknown): StoreSpec[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new StoreInputError("Specs must be a list.", "specs");
  if (value.length > STORE_LIMITS.specs) throw new StoreInputError(`Up to ${STORE_LIMITS.specs} specs.`, "specs");
  const list: StoreSpec[] = [];
  value.forEach((item, index) => {
    const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const label = text(row.label, "specs", `Spec ${index + 1} label`, STORE_LIMITS.specLabel);
    const specValue = text(row.value, "specs", `Spec ${index + 1} value`, STORE_LIMITS.specValue);
    if (!label && !specValue) return;
    if (!label || !specValue) throw new StoreInputError(`Spec ${index + 1} needs a label and a value.`, "specs");
    checkCopy(`${label} ${specValue}`, "specs", `Spec ${index + 1}`);
    list.push({ label, value: specValue });
  });
  return list;
}

function images(value: unknown): StoreImage[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new StoreInputError("Photos must be a list.", "images");
  if (value.length > STORE_LIMITS.images) throw new StoreInputError(`Up to ${STORE_LIMITS.images} photos per product.`, "images");
  return value.map((item, index) => image(item, index));
}

function image(item: unknown, index = 0): StoreImage {
  const row = item && typeof item === "object" ? (item as Record<string, unknown>) : { src: item };
  if (!isSafeStoreImage(row.src)) throw new StoreInputError(`Photo ${index + 1} must be a photo uploaded to this site.`, "images");
  return { src: row.src, alt: text(row.alt, "images", `Photo ${index + 1} alt text`, STORE_LIMITS.alt) };
}

const MENU_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

function optionRule(value: unknown): StoreOnly {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .slice(0, OPTION_LIMITS.menus)
      .map(([menu, names]) => [menu, Array.isArray(names) ? names.slice(0, OPTION_LIMITS.choices).map((name) => text(name, "options", "An option", OPTION_LIMITS.answer)) : []]),
  );
}

/** What the client chooses, the products behind it, and the extras. The products themselves are looked up in checkedOptions. */
function productOptions(value: unknown): StoreOptions {
  if (value === undefined || value === null) return NO_OPTIONS;
  const list = (item: unknown, max: number, what: string): Record<string, unknown>[] => {
    if (item === undefined || item === null) return [];
    if (!Array.isArray(item)) throw new StoreInputError(`${what} must be a list.`, "options");
    if (item.length > max) throw new StoreInputError(`Up to ${max} ${what.toLowerCase()}.`, "options");
    return item.map((row) => (row && typeof row === "object" ? (row as Record<string, unknown>) : {}));
  };
  const body = value as Record<string, unknown>;
  const words = (raw: unknown, label: string, max: number, required = false) => {
    const clean = text(raw, "options", label, max, { required });
    checkCopy(clean, "options", label);
    return clean;
  };
  const menus = list(body.menus, OPTION_LIMITS.menus, "Choices").map((row): StoreMenu => {
    if (typeof row.id !== "string" || !MENU_ID.test(row.id)) throw new StoreInputError("Reload the page and add that choice again.", "options");
    const name = words(row.name, "Choice name", OPTION_LIMITS.name, true);
    return {
      id: row.id,
      group: words(row.group, "Heading", OPTION_LIMITS.name),
      name,
      kind: row.kind === "text" ? "text" : "menu",
      required: row.required !== false,
      hint: words(row.hint, "Help text", OPTION_LIMITS.hint),
      only: optionRule(row.only),
      choices: list(row.choices, OPTION_LIMITS.choices, "Options").map((choice) => {
        const add = choice.add_cents ?? 0;
        if (typeof add !== "number" || !Number.isInteger(add) || add < 0 || add > STORE_LIMITS.maxPriceCents) throw new StoreInputError(`Enter what each option of ${name} adds as an amount in rand.`, "options");
        return { name: words(choice.name, `An option of ${name}`, OPTION_LIMITS.answer, true), add_cents: add, only: optionRule(choice.only) };
      }),
    };
  });
  const problem = menusProblem(menus);
  if (problem) throw new StoreInputError(problem, "options");
  const versions = list(body.versions, OPTION_LIMITS.versions, "Versions").map((row) => {
    const picks = Object.fromEntries(Object.entries((row.picks ?? {}) as Record<string, unknown>).map(([menu, answer]) => [menu, String(answer)]));
    if (!Object.keys(picks).length || typeof row.productId !== "string") throw new StoreInputError("Choose the options and the product for every version.", "options");
    return { picks, productId: row.productId };
  });
  const extras = body.extras === undefined || body.extras === null ? [] : body.extras;
  if (!Array.isArray(extras) || extras.length > OPTION_LIMITS.extras || !extras.every((id) => typeof id === "string")) throw new StoreInputError(`Up to ${OPTION_LIMITS.extras} products can be offered with one product.`, "options");
  return { menus, versions, heading: words(body.heading, "Heading above the extras", OPTION_LIMITS.heading), extras };
}

/** Refuses options that no client could use, or that point at products that aren't there. */
async function checkedOptions(db: D1Database, options: StoreOptions, ownId: string): Promise<string | null> {
  const seen = new Set<string>();
  for (const { picks, productId } of options.versions) {
    const said = Object.values(picks).join(", ");
    if (seen.has(picksKey(picks))) throw new StoreInputError(`${said} is linked to two products. Keep one.`, "options");
    seen.add(picksKey(picks));
    if (Object.keys(picks).some((menu) => options.menus.find((item) => item.id === menu)?.kind !== "menu") || leastAdd(options.menus, picks) === null) {
      throw new StoreInputError(`Nobody can choose ${said} with these choices. Remove that version or change the choices.`, "options");
    }
    if (productId !== ownId && !(await productById(db, productId))) throw new StoreInputError(`The product for ${said} is gone. Choose another.`, "options");
  }
  if (new Set(options.extras).size < options.extras.length || options.extras.includes(ownId)) throw new StoreInputError("Offer each product once, and not the product itself.", "options");
  for (const id of options.extras) if (!(await productById(db, id))) throw new StoreInputError("One of the products you offer with this one is gone. Remove it.", "options");
  return options.menus.length || options.versions.length || options.extras.length || options.heading ? JSON.stringify(options) : null;
}

/** Gives every other product on a shelf the same choices, or the same extras. The products behind the choices stay with their own product. */
async function copyOptions(db: D1Database, body: Record<string, unknown>, actor: string) {
  const row = await existing(db, body.id);
  const source = storedOptions(row);
  if (!isStoreShelf(body.shelf)) throw new StoreInputError("Choose one of the store shelves.", "shelf");
  const menus = body.what === "menus";
  if (!menus && body.what !== "extras") throw new StoreInputError("Choose what to copy.");
  if (menus ? !source.menus.length : !source.extras.length) throw new StoreInputError("Save this product first, then copy.");
  const all = ((await db.prepare("SELECT * FROM store_products").all<ProductRow>()).results || []).filter((other) => !other.archived_at);
  const rows = all.filter((other) => other.shelf === body.shelf);
  const versions = versionIds(all);
  const now = new Date().toISOString();
  const writes = rows.flatMap((other) => {
    const own = storedOptions(other);
    if (other.id === row.id || versions.has(other.id) || (body.replace !== true && (menus ? own.menus.length : own.extras.length))) return [];
    const next: StoreOptions = menus ? { ...own, menus: source.menus, versions: [] } : { ...own, heading: source.heading, extras: source.extras.filter((id) => id !== other.id) };
    return [db.prepare("UPDATE store_products SET options_json = ?, updated_at = ?, updated_by = ? WHERE id = ?").bind(JSON.stringify(next), now, actor, other.id)];
  });
  if (writes.length) await db.batch(writes);
  return writes.length;
}

type ProductInput = Omit<StoreProduct, "id" | "createdAt" | "updatedAt" | "updatedBy" | "active" | "featured" | "sort"> & {
  active?: boolean;
  featured?: boolean;
};

/** Validate a full product (create) or merge a partial one onto `base` (update). */
export function parseProductInput(body: Record<string, unknown>, base?: StoreProduct): ProductInput {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const title = has("title") || !base ? text(body.title, "title", "Product name", STORE_LIMITS.title, { required: true }) : base.title;
  if (title.length < 2) throw new StoreInputError("Enter the product name.", "title");
  const brand = has("brand") || !base ? text(body.brand, "brand", "Brand", STORE_LIMITS.brand, { required: true }) : base.brand;
  const slugRaw = has("slug") || !base ? body.slug : base.slug;
  if (!isStoreSlug(slugRaw)) {
    throw new StoreInputError("Use a web address of 2–80 lower-case letters, numbers and single hyphens (for example falcon-s40i-5-25x50).", "slug");
  }
  const shelfRaw = has("shelf") || !base ? body.shelf : base.shelf;
  if (!isStoreShelf(shelfRaw)) throw new StoreInputError("Choose one of the store shelves.", "shelf");
  const priceCents = has("priceCents") || has("priceZar") || !base ? parsePriceCents(body) : base.priceCents;
  const summary = has("summary") || !base ? text(body.summary, "summary", "Summary", STORE_LIMITS.summary) : base.summary;
  const description =
    has("description") || !base ? text(body.description, "description", "Description", STORE_LIMITS.description, { multiline: true }) : base.description;
  checkCopy(title, "title", "The product name");
  checkCopy(summary, "summary", "The summary");
  checkCopy(description, "description", "The description");
  return {
    slug: slugRaw,
    title,
    brand,
    shelf: shelfRaw,
    priceCents,
    summary,
    description,
    specs: has("specs") || !base ? specs(body.specs) : base.specs,
    images: has("images") || !base ? images(body.images) : base.images,
    stockQty: has("stockQty") ? stockQty(body.stockQty) : base?.stockQty ?? null,
    needsApproval: has("needsApproval") ? (typeof body.needsApproval === "boolean" ? body.needsApproval : null) : base?.needsApproval ?? null,
    options: has("options") ? productOptions(body.options) : base?.options ?? NO_OPTIONS,
    ...(has("active") ? { active: body.active === true } : {}),
    ...(has("featured") ? { featured: body.featured === true } : {}),
  };
}

function actorOf(staff: NonNullable<StoreStaff>) {
  return String(staff.email || staff.name || "staff").slice(0, 160);
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY) throw new StoreInputError("That request is too large.");
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new StoreInputError("That request is too large.");
  try {
    const value = JSON.parse(raw || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new StoreInputError("We couldn’t read that request.");
  }
}

async function slugTaken(db: D1Database, slug: string, exceptId?: string) {
  const row = await productBySlug(db, slug);
  return Boolean(row && row.id !== exceptId);
}

const approvalFlag = (value: boolean | null | undefined) => (typeof value === "boolean" ? Number(value) : null);

// ---------- staff actions ----------

async function createProduct(db: D1Database, body: Record<string, unknown>, actor: string) {
  const input = parseProductInput((body.product as Record<string, unknown>) ?? body);
  if (await slugTaken(db, input.slug)) throw new StoreInputError("Another product already uses that web address.", "slug");
  const now = new Date().toISOString();
  const last = await db.prepare("SELECT MAX(sort) AS top FROM store_products WHERE shelf = ?").bind(input.shelf).first<{ top: number | null }>();
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO store_products (id, slug, title, brand, shelf, price_cents, summary, description, specs_json, images_json, active, featured, sort, stock_qty, needs_approval, options_json, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.slug,
      input.title,
      input.brand,
      input.shelf,
      input.priceCents,
      input.summary,
      input.description,
      JSON.stringify(input.specs),
      JSON.stringify(input.images),
      // New products are drafts unless staff publish straight away.
      input.active ? 1 : 0,
      input.featured ? 1 : 0,
      (Number(last?.top) || 0) + 10,
      input.stockQty ?? null,
      approvalFlag(input.needsApproval),
      await checkedOptions(db, input.options ?? NO_OPTIONS, id),
      now,
      now,
      actor,
    )
    .run();
  return productFromRow((await productById(db, id))!, true);
}

async function existing(db: D1Database, id: unknown) {
  if (typeof id !== "string" || !id || id.length > 64) throw new StoreInputError("Choose a product.");
  const row = await productById(db, id);
  if (!row) throw new StoreNotFound("Product not found.");
  return row;
}

async function updateProduct(db: D1Database, body: Record<string, unknown>, actor: string) {
  const row = await existing(db, body.id);
  const base = productFromRow(row, true);
  const input = parseProductInput((body.product as Record<string, unknown>) ?? {}, base);
  if (input.slug !== base.slug && (await slugTaken(db, input.slug, base.id))) {
    throw new StoreInputError("Another product already uses that web address.", "slug");
  }
  const active = input.active === undefined ? base.active : input.active;
  const featured = input.featured === undefined ? base.featured : input.featured;
  await db
    .prepare(
      `UPDATE store_products SET slug = ?, title = ?, brand = ?, shelf = ?, price_cents = ?, summary = ?, description = ?,
       specs_json = ?, images_json = ?, active = ?, featured = ?, stock_qty = ?, needs_approval = ?, options_json = ?, updated_at = ?, updated_by = ? WHERE id = ?`,
    )
    .bind(
      input.slug,
      input.title,
      input.brand,
      input.shelf,
      input.priceCents,
      input.summary,
      input.description,
      JSON.stringify(input.specs),
      JSON.stringify(input.images),
      active ? 1 : 0,
      featured ? 1 : 0,
      input.stockQty ?? null,
      approvalFlag(input.needsApproval),
      await checkedOptions(db, input.options ?? NO_OPTIONS, base.id),
      new Date().toISOString(),
      actor,
      base.id,
    )
    .run();
  return productFromRow((await productById(db, base.id))!, true);
}

async function setActive(db: D1Database, body: Record<string, unknown>, active: boolean, actor: string) {
  const row = await existing(db, body.id);
  if (active) {
    // Re-validate before going live, so nothing older than today's rules is published.
    parseProductInput({ ...productFromRow(row, true) } as unknown as Record<string, unknown>);
  }
  await db
    .prepare("UPDATE store_products SET active = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(active ? 1 : 0, new Date().toISOString(), actor, row.id)
    .run();
  return productFromRow((await productById(db, row.id))!, true);
}

async function archiveProduct(db: D1Database, body: Record<string, unknown>, actor: string) {
  const row = await existing(db, body.id);
  const now = new Date().toISOString();
  try {
    await db
      .prepare("UPDATE store_products SET active = 0, archived_at = ?, updated_at = ?, updated_by = ? WHERE id = ?")
      .bind(now, now, actor, row.id)
      .run();
  } catch (error) {
    if (error instanceof Error && /no such column:\s*archived_at/i.test(error.message)) {
      await db.prepare("ALTER TABLE store_products ADD COLUMN archived_at TEXT").run().catch(() => null);
      await db
        .prepare("UPDATE store_products SET active = 0, archived_at = ?, updated_at = ?, updated_by = ? WHERE id = ?")
        .bind(now, now, actor, row.id)
        .run();
    } else {
      throw error;
    }
  }
  return row.id;
}

async function restoreProduct(db: D1Database, body: Record<string, unknown>, actor: string) {
  if (typeof body.id !== "string" || !body.id || body.id.length > 64) throw new StoreInputError("Choose a product.");
  const row = await productById(db, body.id, true);
  if (!row) throw new StoreNotFound("Product not found.");
  const now = new Date().toISOString();
  await db
    .prepare("UPDATE store_products SET archived_at = NULL, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(now, actor, row.id)
    .run();
  return productFromRow((await productById(db, row.id))!, true);
}

async function reorder(db: D1Database, body: Record<string, unknown>, actor: string) {
  const ids = body.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 500 || !ids.every((id) => typeof id === "string" && id.length <= 64)) {
    throw new StoreInputError("Send the products in their new order.");
  }
  if (new Set(ids).size !== ids.length) throw new StoreInputError("Each product can appear once.");
  const known = new Set((await listStoreProducts(db, { includeDrafts: true })).map((product) => product.id));
  if (!ids.every((id) => known.has(id as string))) throw new StoreNotFound("Product not found.");
  const now = new Date().toISOString();
  await db.batch(
    (ids as string[]).map((id, index) =>
      db.prepare("UPDATE store_products SET sort = ?, updated_at = ?, updated_by = ? WHERE id = ?").bind((index + 1) * 10, now, actor, id),
    ),
  );
  return ids.length;
}

async function attachImage(db: D1Database, body: Record<string, unknown>, actor: string) {
  const row = await existing(db, body.id);
  const base = productFromRow(row);
  if (base.images.length >= STORE_LIMITS.images) throw new StoreInputError(`Up to ${STORE_LIMITS.images} photos per product.`, "images");
  const added = image({ src: body.src, alt: body.alt }, base.images.length);
  await db
    .prepare("UPDATE store_products SET images_json = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(JSON.stringify([...base.images, added]), new Date().toISOString(), actor, row.id)
    .run();
  return productFromRow((await productById(db, row.id))!, true);
}

async function saveSettings(db: D1Database, body: Record<string, unknown>, actor: string): Promise<StoreSettings> {
  const heroImage = body.heroImage === undefined || body.heroImage === null || body.heroImage === "" ? "" : body.heroImage;
  if (heroImage !== "" && !isSafeStoreImage(heroImage)) throw new StoreInputError("The hero must be a photo uploaded to this site.", "heroImage");
  const heroAlt = text(body.heroAlt, "heroAlt", "Hero alt text", STORE_LIMITS.alt);
  if (heroImage && !heroAlt) throw new StoreInputError("Describe the hero photo for screen readers (alt text).", "heroAlt");
  const intro = text(body.intro, "intro", "Intro", STORE_LIMITS.intro);
  checkCopy(intro, "intro", "The intro");
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO store_settings (id, hero_image, hero_alt, hero_right, intro, updated_at, updated_by) VALUES (1, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET hero_image = excluded.hero_image, hero_alt = excluded.hero_alt, hero_right = excluded.hero_right, intro = excluded.intro,
       updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .bind(heroImage as string, heroAlt, heroImage && body.heroRight === true ? 1 : 0, intro, now, actor)
    .run();
  return { ...(await readStoreSettings(db)), updatedBy: actor };
}

// ---------- router ----------

const PRODUCT_PATH = /^\/api\/store\/products\/([^/]+)$/;

function rateLimited(error: unknown) {
  return Boolean(error && typeof error === "object" && (error as { status?: number }).status === 429);
}

export async function handleStoreApi(path: string, request: Request, ctx: StoreApiContext): Promise<Response | null> {
  if (path !== "/api/store" && !path.startsWith("/api/store/")) return null;
  const { db, staff } = ctx;
  const hidden = ctx.hidden ?? isStaffPreviewOnlyPath("/store");
  try {
    if (path === "/api/store/products" || PRODUCT_PATH.test(path)) {
      if (request.method !== "GET" && request.method !== "HEAD") return json(405, { error: "Method not allowed." });
      // Hidden while it is built: the public gets the same 404 as the pages.
      if (hidden && !staff) return json(404, { error: "Not found." });
      if (ctx.limit && !staff) await ctx.limit(`store-read:${ctx.clientKey || "unknown"}`, 240, 60);
      const match = path.match(PRODUCT_PATH);
      if (!match) {
        const [products, settings] = await Promise.all([listStoreProducts(db), readStoreSettings(db)]);
        return json(200, { ok: true, currency: "ZAR", products, settings });
      }
      let slug = "";
      try {
        slug = decodeURIComponent(match[1]);
      } catch {
        return json(404, { error: "Not found." });
      }
      if (!isStoreSlug(slug)) return json(404, { error: "Not found." });
      const preview = Boolean(staff) && new URL(request.url).searchParams.get("preview") === "1";
      const product = await storeProductPage(db, slug, preview);
      return product ? json(200, { ok: true, currency: "ZAR", product }) : json(404, { error: "Not found." });
    }

    if (path === "/api/store/admin") {
      if (!staff) return json(401, { error: "Staff sign-in required." });
      if (request.method === "GET") {
        const [products, settings] = await Promise.all([listStoreProducts(db, { includeDrafts: true }), readStoreSettings(db)]);
        return json(200, { ok: true, currency: "ZAR", products, settings });
      }
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const actor = actorOf(staff);
      if (ctx.limit) await ctx.limit(`store-write:${actor}`, 600, 600);
      const body = await readBody(request);
      const action = String(body.action || "");
      try {
        switch (action) {
          case "create":
            return json(201, { ok: true, product: await createProduct(db, body, actor) });
          case "update":
            return json(200, { ok: true, product: await updateProduct(db, body, actor) });
          case "publish":
            return json(200, { ok: true, product: await setActive(db, body, true, actor) });
          case "unpublish":
            return json(200, { ok: true, product: await setActive(db, body, false, actor) });
          case "archive":
          case "delete":
            return json(200, { ok: true, id: await archiveProduct(db, body, actor), archived: true });
          case "restore":
            return json(200, { ok: true, product: await restoreProduct(db, body, actor) });
          case "reorder":
            return json(200, { ok: true, count: await reorder(db, body, actor) });
          case "attach-image":
            return json(200, { ok: true, product: await attachImage(db, body, actor) });
          case "copy-options":
            return json(200, { ok: true, count: await copyOptions(db, body, actor) });
          case "settings":
            return json(200, { ok: true, settings: await saveSettings(db, body, actor) });
          default:
            return json(400, { error: "Unknown action." });
        }
      } catch (error) {
        if (missingTable(error)) {
          return json(503, { error: "The store tables are not set up yet (migration 0012_store_products.sql)." });
        }
        if (error instanceof Error && /UNIQUE constraint failed: store_products\.slug/i.test(error.message)) {
          return json(400, { error: "Another product already uses that web address.", field: "slug" });
        }
        throw error;
      }
    }
    if (path === "/api/store/cart" || path === "/api/store/checkout") {
      if (hidden && !staff) return json(404, { error: "Not found." });
      const cartKey = cartKeyFor(request, ctx);
      await mergeGuestCartIfPresent(db, request, ctx, cartKey);

      if (path === "/api/store/cart") {
        if (request.method === "GET") {
          const cart = await loadHydratedCart(db, cartKey);
          return json(200, { ok: true, currency: "ZAR", ...cart });
        }
        if (request.method === "DELETE") {
          await saveCartItems(db, cartKey, ctx.client?.id ?? null, []);
          return json(200, { ok: true, currency: "ZAR", items: [], totalCents: 0, itemCount: 0, needsApproval: false, unavailable: [] });
        }
        if (request.method !== "POST") return json(405, { error: "Method not allowed." });
        const body = await readBody(request);
        const action = String(body.action || "set");
        const existing = await readRawCartItems(db, cartKey);
        if (action === "clear") {
          await saveCartItems(db, cartKey, ctx.client?.id ?? null, []);
          return json(200, { ok: true, currency: "ZAR", items: [], totalCents: 0, itemCount: 0, needsApproval: false, unavailable: [] });
        }
        const productId = String(body.productId || "").trim();
        if (!productId) throw new StoreInputError("Choose a product first.", "productId");
        const picks = picksFrom(body.picks);
        const key = lineKey(productId, picks);
        const qty = Math.max(0, Math.min(99, Math.round(Number(body.quantity ?? 1))));
        const lineOf = (row: RawCartItem) => lineKey(row.productId, row.picks);
        // `instead`: the line whose options are being changed.
        const kept = typeof body.instead === "string" ? existing.filter((row) => lineOf(row) !== body.instead) : existing;
        const next = kept.filter((row) => lineOf(row) !== key);
        if (action !== "remove" && qty > 0) {
          const line = await priceLine(db, { productId, picks, quantity: qty });
          if (!line) throw new StoreNotFound("That product is not available.");
          if (line.priceCents === null) throw new StoreInputError("Use Get Quote for items without a listed price.", "productId");
          if (line.problem) throw new StoreInputError(line.problem, "picks");
          const before = kept.find((row) => lineOf(row) === key)?.quantity || 0;
          const quantity = Math.min(99, action === "add" ? before + qty : qty);
          // Two lines can sell the same product. Lowering a quantity is always allowed; the checkout checks stock again.
          let sameStock = 0;
          for (const row of next) sameStock += (await priceLine(db, row))?.stock.id === line.stock.id ? row.quantity : 0;
          if (quantity > before && overStock(line.stock, quantity + sameStock)) throw new StoreInputError(OVER_STOCK(line.row.title), "quantity");
          next.push({ productId, quantity, ...(Object.keys(picks).length ? { picks } : {}) });
        }
        await saveCartItems(db, cartKey, ctx.client?.id ?? null, next);
        const cart = await loadHydratedCart(db, cartKey);
        return json(200, { ok: true, currency: "ZAR", ...cart });
      }

      // POST /api/store/checkout
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const buyer = ctx.client || (staff ? { id: "", name: staff.name || staff.email, email: staff.email, phone: "" } : null);
      if (!buyer || !buyer.email) {
        return json(401, { error: "Please sign in to your client space to confirm your order.", code: "CLIENT_SIGNIN_REQUIRED" });
      }
      const body = await readBody(request);
      if (body.termsAccepted !== true) {
        throw new StoreInputError("Please acknowledge the Order & Import Terms before confirming your order.", "termsAccepted");
      }
      const termsVersion = String(body.termsVersion || ORDER_TERMS_VERSION).trim() || ORDER_TERMS_VERSION;
      const idempotencyKey = String(body.idempotencyKey || "").trim().slice(0, 120) || undefined;

      // Fast idempotency check BEFORE reading cart (cart is already empty on duplicate click!)
      if (idempotencyKey) {
        const dup = await db.prepare("SELECT * FROM cn_orders WHERE idempotency_key = ?").bind(idempotencyKey).first<Record<string, unknown>>();
        if (dup) {
          const inv = await db.prepare("SELECT * FROM cn_documents WHERE order_id = ? AND kind = 'invoice' ORDER BY created_at DESC LIMIT 1").bind(String(dup.id)).first<Record<string, unknown>>();
          const settings = await readOperationsSettings(db);
          return json(200, { ok: true, deduplicated: true, order: dup, invoice: inv, eft: settings.eft.accountNumber ? settings.eft : null });
        }
      }

      const cart = await loadHydratedCart(db, cartKey);
      if (!cart.items.length && !cart.unavailable.length) throw new StoreInputError("Your cart is empty.");
      const expected = body.expectedTotalCents;
      if (cart.unavailable.length || (expected !== undefined && Number(expected) !== cart.totalCents)) {
        // Never charge a price or a list of items the client hasn't seen.
        await saveCartItems(db, cartKey, ctx.client?.id ?? null, cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity, ...(Object.keys(i.picks).length ? { picks: i.picks } : {}) })));
        return json(409, {
          error: cart.unavailable.length
            ? `${cart.unavailable.join(", ")} can no longer be ordered, so we took it out of your cart. Check the new total, then confirm again.`
            : "A price changed since you opened this page. Check the new total, then confirm again.",
          code: "CART_CHANGED",
          cart,
        });
      }
      if (cart.totalCents <= 0) throw new StoreInputError("Your cart has no priced items.");

      const title =
        cart.items.length === 1
          ? cart.items[0].product.title
          : `${cart.items[0].product.title} + ${cart.items.length - 1} more component${cart.items.length - 1 === 1 ? "" : "s"}`;

      const stockTaken = await takeStock(db, cart.items);
      const placeOrder = () => createOrderRecord(db, {
        source: "store",
        idempotencyKey,
        clientName: String(body.clientName || buyer.name || buyer.email).slice(0, 120),
        clientEmail: buyer.email,
        clientPhone: String(body.clientPhone || buyer.phone || "").slice(0, 40),
        title,
        notes: String(body.notes || "").slice(0, 2000),
        totalCents: cart.totalCents,
        termsAccepted: true,
        termsVersion,
        awaitApproval: cart.needsApproval,
        payload: { stockTaken, awaitApproval: cart.needsApproval, cartItems: cart.items.map((i) => ({ id: i.product.id, slug: i.sku, title: described(i.product.title, i.choices), qty: i.quantity, unitPriceCents: i.unitPriceCents })) },
        items: cart.items.map((i) => ({
          productId: i.product.id,
          kind: "component" as const,
          title: described(i.product.title, i.choices),
          sku: i.sku,
          spec: { brand: i.product.brand, shelf: i.product.shelf, ...(i.choices.length ? { options: i.choices } : {}) },
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
        })),
      });
      // Two clicks at the same moment collide on a UNIQUE key; trying again finds the order the other one made.
      let created: Awaited<ReturnType<typeof createOrderRecord>> | null = null;
      for (let attempt = 1; !created; attempt += 1) {
        try {
          created = await placeOrder();
        } catch (error) {
          const collided = error instanceof Error && /UNIQUE constraint failed: cn_(orders\.idempotency_key|clients\.email)/i.test(error.message);
          if (!collided || attempt >= 3) {
            await returnStock(db, stockTaken);
            throw error;
          }
        }
      }
      if (created.deduplicated) await returnStock(db, stockTaken);

      await saveCartItems(db, cartKey, ctx.client?.id ?? null, []);
      const settings = await readOperationsSettings(db);
      const eft = settings.eft.accountNumber ? settings.eft : null;
      if (ctx.onOrderCreated && created.order && !created.deduplicated) {
        await ctx.onOrderCreated({ order: created.order, invoice: created.invoice, eft }).catch(() => null);
      }
      return json(created.deduplicated ? 200 : 201, {
        ok: true,
        deduplicated: created.deduplicated,
        order: created.order,
        invoice: created.invoice,
        eft,
      });
    }

    return json(404, { error: "Not found." });
  } catch (error) {
    if (error instanceof StoreInputError) return json(400, { error: error.message, ...(error.field ? { field: error.field } : {}) });
    if (error instanceof StoreNotFound) return json(404, { error: error.message || "Not found." });
    if (rateLimited(error)) return json(429, { error: "Too many requests. Please wait a minute and try again." });
    console.error("[store] request failed", error instanceof Error ? error.message : "unknown");
    return json(503, { error: "The store is temporarily unavailable. Please try again." });
  }
}

type RawCartItem = { productId: string; quantity: number; picks?: StorePicks };

function picksFrom(value: unknown): StorePicks {
  if (value === undefined || value === null) return {};
  const entries = typeof value === "object" && !Array.isArray(value) ? Object.entries(value as Record<string, unknown>) : null;
  if (!entries || entries.length > OPTION_LIMITS.menus || !entries.every(([, answer]) => typeof answer === "string" && answer.length <= 200)) throw new StoreInputError("Choose the options again.", "picks");
  return cleanPicks(Object.fromEntries(entries.map(([menu, answer]) => [menu, text(answer, "picks", "That option", OPTION_LIMITS.answer)])));
}

/** A cart line against the product as it is now: what it costs, which product leaves the shelf, and what is wrong with it. */
async function priceLine(db: D1Database, entry: RawCartItem) {
  const row = await productById(db, entry.productId);
  if (!row || !sellable(row)) return null;
  const options = storedOptions(row);
  const picks = entry.picks ?? {};
  const { choices, addCents, problem } = answerFor(options.menus, picks);
  let stock = row;
  let wrong = problem;
  if (!wrong && decidingMenus(options).length) {
    const version = versionFor(options, picks);
    const found = version ? await productById(db, version.productId) : null;
    if (found && typeof found.price_cents === "number") stock = found;
    else wrong = "That combination is not available. Choose another.";
  }
  const base = row.price_cents === null || row.price_cents === undefined ? null : Number(stock.price_cents);
  return { row, stock, picks, choices, problem: wrong, priceCents: base === null ? null : base + addCents };
}

function guestKeyFromHeader(request: Request): string | null {
  const headerKey = request.headers.get("x-cn-cart-key")?.trim();
  return headerKey && /^[A-Za-z0-9_-]{8,80}$/.test(headerKey) ? `guest:${headerKey}` : null;
}

function cartKeyFor(request: Request, ctx: StoreApiContext): string {
  if (ctx.sessionKey) return ctx.sessionKey;
  if (ctx.client?.id) return `client:${ctx.client.id}`;
  const guest = guestKeyFromHeader(request);
  if (guest) return guest;
  if (ctx.staff?.email) return `staff:${ctx.staff.email.toLowerCase()}`;
  return `anon:${ctx.clientKey || "default"}`;
}

/** Merge any pre-login guest cart items into the signed-in client's cart and clear the guest row. */
async function mergeGuestCartIfPresent(db: D1Database, request: Request, ctx: StoreApiContext, targetKey: string) {
  if (!ctx.client?.id) return;
  const guestKey = guestKeyFromHeader(request);
  if (!guestKey || guestKey === targetKey) return;
  const guestItems = await readRawCartItems(db, guestKey);
  if (!guestItems.length) return;
  const clientItems = await readRawCartItems(db, targetKey);
  const byLine = new Map<string, RawCartItem>();
  for (const item of [...clientItems, ...guestItems]) {
    const key = lineKey(item.productId, item.picks);
    byLine.set(key, { ...item, quantity: Math.min(99, (byLine.get(key)?.quantity || 0) + item.quantity) });
  }
  const merged = [...byLine.values()];
  await saveCartItems(db, targetKey, ctx.client.id, merged);
  await saveCartItems(db, guestKey, null, []);
}

async function readRawCartItems(db: D1Database, sessionKey: string): Promise<RawCartItem[]> {
  const row = await db.prepare("SELECT items_json FROM store_carts WHERE session_key = ?").bind(sessionKey).first<{ items_json: string }>();
  if (!row?.items_json) return [];
  try {
    const parsed = JSON.parse(row.items_json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r) => r && typeof r.productId === "string" && Number(r.quantity) > 0)
      .map((r) => ({ productId: String(r.productId), quantity: Math.min(99, Math.round(Number(r.quantity))), ...(r.picks && typeof r.picks === "object" ? { picks: r.picks as StorePicks } : {}) }));
  } catch {
    return [];
  }
}

async function saveCartItems(db: D1Database, sessionKey: string, clientId: string | null, items: RawCartItem[]) {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO store_carts (id, client_id, session_key, items_json, updated_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_key) DO UPDATE SET
         client_id = COALESCE(excluded.client_id, store_carts.client_id),
         items_json = excluded.items_json,
         updated_at = excluded.updated_at`,
    )
    .bind(crypto.randomUUID(), clientId, sessionKey, JSON.stringify(items), now, now)
    .run();
}

/** Only what a shopper could open and buy right now can be ordered, whoever is signed in. */
function sellable(row: ProductRow): boolean {
  return Number(row.active) === 1 && !row.archived_at && isStoreShelf(row.shelf);
}

const overStock = (row: ProductRow, quantity: number) => row.stock_qty !== null && row.stock_qty !== undefined && quantity > Number(row.stock_qty);

/** No counts here: the store never shows stock levels (owner rule in src/lib/store.ts). */
const OVER_STOCK = (title: string) => `We can’t supply that many of ${title} right now. Choose a smaller quantity, or ask us on WhatsApp.`;

type StockLine = { productId: string; quantity: number };

/** Take counted stock in one conditional write per product, so two buyers can't both get the last one. */
async function takeStock(db: D1Database, items: Array<{ product: StoreProduct; stockId: string; quantity: number }>): Promise<StockLine[]> {
  const taken: StockLine[] = [];
  for (const { product, stockId, quantity } of items) {
    const row = await productById(db, stockId);
    if (!row || row.stock_qty === null || row.stock_qty === undefined) continue;
    const result = await db
      .prepare("UPDATE store_products SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?")
      .bind(quantity, stockId, quantity)
      .run();
    if (!Number(result.meta?.changes)) {
      await returnStock(db, taken);
      throw new StoreInputError(OVER_STOCK(product.title), "quantity");
    }
    taken.push({ productId: stockId, quantity });
  }
  return taken;
}

async function returnStock(db: D1Database, taken: StockLine[]) {
  for (const line of taken) {
    await db.prepare("UPDATE store_products SET stock_qty = stock_qty + ? WHERE id = ? AND stock_qty IS NOT NULL").bind(line.quantity, line.productId).run();
  }
}

async function loadHydratedCart(db: D1Database, sessionKey: string) {
  const raw = await readRawCartItems(db, sessionKey);
  const items: Array<{ line: string; product: StoreProduct; picks: StorePicks; choices: [string, string][]; sku: string; stockId: string; quantity: number; unitPriceCents: number; lineTotalCents: number }> = [];
  let totalCents = 0;
  let itemCount = 0;
  let needsApproval = false;
  const unavailable: string[] = [];
  const checkFirst = (row: ProductRow) => storeNeedsApproval({ shelf: row.shelf, needsApproval: row.needs_approval === null || row.needs_approval === undefined ? null : Number(row.needs_approval) === 1 });
  for (const entry of raw) {
    const line = await priceLine(db, entry);
    if (!line || line.priceCents === null || line.problem) {
      unavailable.push(line?.row.title || (await productById(db, entry.productId))?.title || "An item");
      continue;
    }
    if (checkFirst(line.row) || checkFirst(line.stock)) needsApproval = true;
    const product = productFromRow(line.row);
    const photos = productFromRow(line.stock).images;
    const lineTotalCents = line.priceCents * entry.quantity;
    items.push({
      line: lineKey(entry.productId, entry.picks),
      product: photos.length ? { ...product, images: photos } : product,
      picks: line.picks,
      choices: line.choices,
      sku: line.stock.slug,
      stockId: line.stock.id,
      quantity: entry.quantity,
      unitPriceCents: line.priceCents,
      lineTotalCents,
    });
    totalCents += lineTotalCents;
    itemCount += entry.quantity;
  }
  return { items, totalCents, itemCount, needsApproval, unavailable };
}

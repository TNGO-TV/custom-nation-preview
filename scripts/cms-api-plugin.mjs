import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { brandSlugForTileCode, canonicalBrandTileLines } from "../src/lib/brand-tile-skus.mjs";
import { canonicalShelfQuoteLine, shelfSpecFamily } from "../src/lib/usa-live-prices.mjs";
import { devPricesResult, readDevUsaPrices } from "./usa-prices-dev.mjs";
import { applyLandedPricing, mergeUsaSearch, normaliseRigGraph, normaliseRigResults, rigDefaultPicks, searchCnCatalogue } from "../src/lib/usa-search.mjs";
import { publicLandedZar } from "../src/lib/landed-cost.mjs";
import landedRates from "../server/landed-cost-rates.json" with { type: "json" };

/** Dev: static card, no live FX. */
const devToZar = (usd) => publicLandedZar(usd, "other", landedRates);

/** Dev mirror of server/usa-search-api.ts (setup): RIG graph + default picks. */
async function handleDevUsaSetup(req) {
  const id = String(new URL(req.url || "/", "http://localhost").searchParams.get("id") || "").trim().slice(0, 120);
  if (!id.startsWith("rig:")) return { status: 200, body: { ok: true, centre: null, groups: [], picks: {} } };
  const rigBase = (process.env.RIG_URL || "https://rig.tervory.com").replace(/\/+$/, "");
  const headers = { accept: "application/json", "x-rig-key": process.env.RIG_PUBLIC_KEY || "rk_pub_customnation" };
  const rid = id.slice(4);
  const get = (url, init) => fetch(url, { ...init, headers: { ...headers, ...(init && init.body ? { "content-type": "application/json" } : {}) }, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [graph, setups] = await Promise.all([
    get(`${rigBase}/v1/rig/graph/${encodeURIComponent(rid)}`),
    get(`${rigBase}/v1/rig/setups`, { method: "POST", body: JSON.stringify({ product_id: rid }) }),
  ]);
  if (!graph) return { status: 404, body: { ok: false, error: "No such product." } };
  const shaped = normaliseRigGraph(graph);
  if (shaped.centre) applyLandedPricing([shaped.centre], devToZar);
  for (const g of shaped.groups) applyLandedPricing(g.products, devToZar);
  return { status: 200, body: { ok: true, ...shaped, picks: rigDefaultPicks(setups) } };
}

/** Dev mirror of server/usa-search-api.ts: RIG public search + the local price read. */
async function handleDevUsaSearch(req) {
  const q = String(new URL(req.url || "/", "http://localhost").searchParams.get("q") || "").trim().slice(0, 80);
  if (q.length < 2) return { status: 400, body: { ok: false, error: "Type at least two characters." } };
  const rigBase = (process.env.RIG_URL || "https://rig.tervory.com").replace(/\/+$/, "");
  const rigKey = process.env.RIG_PUBLIC_KEY || "rk_pub_customnation";
  const rig = await fetch(`${rigBase}/v1/rig/search?${new URLSearchParams({ q, limit: "12" })}`, {
    headers: { accept: "application/json", "x-rig-key": rigKey },
    signal: AbortSignal.timeout(5000),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => normaliseRigResults(body))
    .catch(() => ({ results: [], exact: null, message: "" }));
  applyLandedPricing(rig.results, devToZar);
  const prices = await readDevUsaPrices().catch(() => null);
  const items = prices && prices.body && prices.body.ok && Array.isArray(prices.body.items) ? prices.body.items : [];
  const cn = searchCnCatalogue(q, items);
  return {
    status: 200,
    body: { ok: true, q, results: mergeUsaSearch(cn, rig.results), exactMatch: rig.exact, message: rig.message, sources: { rig: rig.results.length, customNation: cn.length } },
  };
}
import { deliverUsaPoEmail, usaPoAddresses } from "../server/hostinger-mail.mjs";

/** Dev mirror of Worker robots/sitemaps (server/middleware/custom-nation-access.ts). */
async function serveSeoDocument(server, path, res) {
  try {
    const [{ robotsTxt, comingSoonSitemapXml, emptyNewsSitemapXml }, { publicSitemapXml, SITEMAP_REVISION }, comingSoon] = await Promise.all([
      server.ssrLoadModule("/src/lib/public-seo.ts"),
      server.ssrLoadModule("/src/lib/sitemap.ts"),
      server.ssrLoadModule("/src/lib/coming-soon-gate.ts"),
    ]);
    const wall = Boolean(comingSoon.COMING_SOON_ONLY);
    if (path === "/robots.txt") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.end(robotsTxt(wall));
      return true;
    }
    let body;
    if (wall) {
      body = path === "/sitemap.xml" ? comingSoonSitemapXml(SITEMAP_REVISION) : emptyNewsSitemapXml();
    } else if (path === "/sitemap.xml") {
      let articles = [];
      try {
        const news = await server.ssrLoadModule("/src/lib/news-loader.ts");
        articles = (await news.loadNewsArticles()) || [];
      } catch {
        articles = [];
      }
      body = publicSitemapXml(articles);
    } else {
      // news-sitemap: empty in local dev when Notion/D1 is unavailable
      try {
        const newsMod = await server.ssrLoadModule("/server/notion-import.ts");
        const news = await server.ssrLoadModule("/src/lib/news-loader.ts");
        const articles = (await news.loadNewsArticles()) || [];
        body = newsMod.newsSitemap(articles);
      } catch {
        body = emptyNewsSitemapXml();
      }
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(body);
    return true;
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end(error instanceof Error ? error.message : "SEO document unavailable.");
    return true;
  }
}

const PRIVATE_DIR = process.env.CUSTOM_NATION_DATA_DIR || join(process.cwd(), ".local-data");
const CMS_FILE = join(PRIVATE_DIR, "cms-ledger.json");
const WS_FILE = join(PRIVATE_DIR, "workspace-ledger.json");
const CATALOGUE_FILE = join(process.cwd(), "src/lib/catalogue-data.json");
const QBO_TOKEN_FILE = join(PRIVATE_DIR, "qbo-tokens.json");
const QBO_AUTHORIZE_URL = "https://appcenter.intuit.com/connect/oauth2";
const QBO_SCOPES = "com.intuit.quickbooks.accounting openid profile email";

const JOURNEY_STEPS = [
  { status: "Booking Confirmed", subs: ["quote-accepted", "invoice-sent", "payment-received"] },
  { status: "Journey begun", subs: ["usa-order", "export-permit-applied"] },
  { status: "SAPS Import Application Submitted", subs: ["saps-import-proof", "id-upload", "competency-upload"] },
  { status: "Export Permit Approved", subs: ["export-permit-approved"] },
  { status: "Import Permit Approved", subs: ["import-permit-approved"] },
  { status: "International Delivery Confirmed", subs: ["air-freight-logged"] },
  { status: "Order Arrived in South Africa", subs: ["customs-cleared", "saps-cleared", "secure-transport"] },
  { status: "Arrived At Dealership", subs: ["dl-saps-217", "dl-saps-350b", "dl-motivation"] },
  { status: "Submit at local DFO", subs: ["dfo-proof"] },
  { status: "Collection", subs: ["licence-approved", "id-licence-register", "taken-delivery"] },
];

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}
function writeJson(file, data) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
  renameSync(temporary, file);
}
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "private, no-store");
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 262144) { reject(new Error("Request is too large.")); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("We couldn’t read that request."));
      }
    });
    req.on("error", reject);
  });
}
function cookie(req, name) {
  const raw = String(req.headers.cookie || "");
  const match = raw
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}
function saPhone(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  if (digits.startsWith("27") && digits.length === 11) return digits;
  return "";
}
function publicClient(client) {
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone || "",
    city: client.city || "",
    phone_verified: !!client.phone_verified,
  };
}
function publicRecord(row) {
  const draft = row.draft || row.published || {};
  const published = row.published || null;
  return {
    kind: row.kind,
    slug: row.slug,
    revision: row.revision || 0,
    draft,
    visible: Boolean(published),
    hasDraft: Boolean(row.draft) && JSON.stringify(row.draft) !== JSON.stringify(published),
    updatedAt: row.updated_at || row.updatedAt || "",
  };
}

function writePublishedNews(ledger) {
  const articles = ledger.records
    .filter((row) => row.kind === "article" && row.published)
    .map((row) => row.published)
    .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
  writeJson(join(process.cwd(), "src/lib/news-data.json"), { articles });
}

function publishedOf(ledger, kind) {
  return ledger.records.filter((row) => row.kind === kind && row.published).map((row) => row.published);
}

function writePublishedCatalogue(ledger) {
  const data = readJson(CATALOGUE_FILE);
  const brands = publishedOf(ledger, "brand");
  if (brands.length) {
    data.brands = brands.sort(
      (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.name || "").localeCompare(String(b.name || "")),
    );
  }
  const colMap = new Map((data.collection || []).map((item) => [item.slug, item]));
  for (const item of publishedOf(ledger, "collection")) {
    if (item?.slug) colMap.set(item.slug, item);
  }
  for (const row of ledger.records.filter((r) => r.kind === "collection" && !r.published)) {
    colMap.delete(row.slug);
  }
  data.collection = [...colMap.values()];
  data.specials = publishedOf(ledger, "special")
    .filter((s) => s && s.active !== false)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.name || "").localeCompare(String(b.name || "")));
  const groups = publishedOf(ledger, "configurator-group").filter((g) => g && g.active !== false);
  const options = publishedOf(ledger, "configurator-option").filter((o) => o && o.active !== false);
  if (groups.length) data.configuratorGroups = groups;
  if (options.length) data.configuratorOptions = options;
  writeJson(CATALOGUE_FILE, data);
}

function writePublishedHomepage(ledger) {
  const page = ledger.records.find((row) => row.kind === "page" && row.slug === "home" && row.published);
  if (!page?.published) return;
  const published = page.published;
  const copy = {
    heroEyebrow: published.heroEyebrow || "",
    heroTitleLine1: published.heroTitleLine1 || "",
    heroTitleLine2: published.heroTitleLine2 || "",
    heroBody: published.heroBody || "",
    brandsEyebrow: published.brandsEyebrow || "",
    brandsTitle: published.brandsTitle || "",
    brandsSubtitle: published.brandsSubtitle || "",
    brandsIntro: published.brandsIntro || "",
    experienceEyebrow: published.experienceEyebrow || "",
    experienceTitle: published.experienceTitle || "",
    experienceBody1: published.experienceBody1 || "",
    experienceBody2: published.experienceBody2 || "",
    usaEyebrow: published.usaEyebrow || "",
    usaTitle: published.usaTitle || "",
    usaSubtitle: published.usaSubtitle || "",
    usaBody: published.usaBody || "",
    closingEyebrow: published.closingEyebrow || "",
  };
  writeJson(join(process.cwd(), "src/lib/homepage-data.json"), copy);
}

function writePublishedUsa(ledger) {
  const page = ledger.records.find((row) => row.kind === "page" && row.slug === "usa" && row.published);
  if (!page?.published) return;
  const published = page.published;
  const copy = {
    slug: "usa",
    name: published.name || "SA–USA pipeline",
    heroEyebrow: published.heroEyebrow || "",
    heroTitle: published.heroTitle || "",
    heroBody: published.heroBody || "",
    pathEyebrow: published.pathEyebrow || "",
    pathTitle: published.pathTitle || "",
    pathSubtitle: published.pathSubtitle || "",
    pathIntro: published.pathIntro || "",
    steps: Array.isArray(published.steps) ? published.steps : [],
    quoteEyebrow: published.quoteEyebrow || "",
    quoteTitle: published.quoteTitle || "",
    quoteSubtitle: published.quoteSubtitle || "",
    quoteIntro: published.quoteIntro || "",
    quotes: Array.isArray(published.quotes) ? published.quotes : [],
    slotsEyebrow: published.slotsEyebrow || "",
    slotsTitle: published.slotsTitle || "",
    slotsSubtitle: published.slotsSubtitle || "",
    slotsIntro: published.slotsIntro || "",
    slotCount: Number(published.slotCount) || 0,
    contactEyebrow: published.contactEyebrow || "",
    contactTitle: published.contactTitle || "",
    contactSubtitle: published.contactSubtitle || "",
    contactIntro: published.contactIntro || "",
  };
  writeJson(join(process.cwd(), "src/lib/usa-data.json"), copy);
}


const HOTSPOT_FILE = join(process.cwd(), "src/lib/hotspot-banner-data.json");

function hotspotSeedBanners() {
  try {
    const data = readJson(HOTSPOT_FILE);
    return Array.isArray(data.banners) ? data.banners.filter((banner) => banner && banner.slug) : [];
  } catch {
    return [];
  }
}

/** Built-in markers stay in the seed file. A ledger row replaces its slug; an unpublished new banner drops off. */
function mergedHotspotBanners(ledger) {
  const bySlug = new Map(hotspotSeedBanners().map((banner) => [banner.slug, banner]));
  for (const row of ledger.records.filter((item) => item.kind === "hotspot-banner")) {
    if (row.published && row.published.active !== false && row.published.artwork) bySlug.set(row.slug, row.published);
    else if (!hotspotSeedBanners().some((banner) => banner.slug === row.slug)) bySlug.delete(row.slug);
  }
  return [...bySlug.values()].sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.name || "").localeCompare(String(b.name || "")),
  );
}

function writePublishedHotspots() {
  // Do not rewrite hotspot-banner-data.json. A content save used to replace that
  // file with the ledger's published banners, which wiped the built-in markers
  // whenever none were published. The public page reads the seed file, then
  // overlays /api/public/content.
}

function writesRepoContent() {
  const override = process.env.CUSTOM_NATION_DATA_DIR;
  if (!override) return true;
  const normal = join(process.cwd(), ".local-data");
  return override === normal || override.startsWith(`${normal}/`);
}

function writePublishedSite(ledger, kind) {
  // A throwaway data dir (the automated editor test) must not rewrite the
  // repo's published JSON. A hotspot save must not replace news, catalogue,
  // homepage, or SA–USA copy with whatever else is in the ledger.
  if (!writesRepoContent()) return;
  if (kind === "hotspot-banner") {
    writePublishedHotspots();
    return;
  }
  writePublishedHotspots();
  writePublishedNews(ledger);
  writePublishedCatalogue(ledger);
  writePublishedHomepage(ledger);
  writePublishedUsa(ledger);
}

function publishedCatalogue() {
  const data = readJson(CATALOGUE_FILE);
  return {
    configuratorGroups: data.configuratorGroups || [],
    configuratorOptions: data.configuratorOptions || [],
    terms: "",
  };
}

function validateSelection({ optionSlugs, specFamily }, catalogue) {
  const options = catalogue.configuratorOptions || [];
  const selected = optionSlugs
    .map((slug) => options.find((o) => o.slug === slug))
    .filter(Boolean);
  if (!selected.length) return { ok: false, status: 400, error: "Choose your build options." };
  const lineItems = selected.map((o) => ({
    slug: o.slug,
    name: o.name,
    stepKey: o.stepKey,
    sku: o.sku || "",
    priceCents: o.priceCents || 0,
    currency: "ZAR",
  }));
  return { ok: true, lineItems, totalCents: lineItems.reduce((n, i) => n + i.priceCents, 0), specFamily };
}

function ensureAutomation(ws) {
  ws.automation ??= {
    autoOpenJourneyOnPayment: true,
    autoPaperworkOnPayment: true,
    autoPublishQuoteDocument: true,
    autoQueueQuickBooks: false,
    invoiceOnAccepted: true,
    invoiceSkipZero: true,
    invoiceTaxPercent: 0,
    invoiceDueDays: 0,
    invoiceQueueQuickBooks: false,
    invoiceQueueEmail: true,
    notifyUsaOnPaid: true,
    usaEmails: "",
    usaWhatsapp: "",
    usCatalogueKey: "",
  };
  ws.quickbooks ??= {
    connected: false,
    environment: "production",
    company: "",
    realmId: "",
    currency: "ZAR",
    matchCustomersBy: "email",
    createCustomerIfMissing: true,
    syncEstimateOnQuoted: true,
    syncInvoiceOnAccepted: true,
    syncPaymentOnReceipt: false,
    incomeAccount: "",
    itemName: "Custom rifle build",
    taxCode: "",
    lastError: "",
    lastSyncAt: "",
  };
  ws.outbox ??= [];
  ws.paperwork ??= [];
  ws.receipts ??= [];
  ws.audit ??= [];
  ws.otps ??= [];
  ws.sessions ??= [];
  ws.clients ??= [];
  ws.quoteRequests ??= [];
  ws.documents ??= [];
  ws.journeys ??= [];
  ws.updates ??= [];
  ws.messages ??= [];
  return ws;
}

function enqueue(ws, type, payload, now) {
  ws.outbox.unshift({
    id: randomUUID(),
    type,
    status: "queued",
    payload,
    error: "",
    created_at: now,
    updated_at: now,
  });
}

function tickSub(journey, subId, now) {
  journey.checks = Array.isArray(journey.checks) ? journey.checks : [];
  if (!journey.checks.includes(subId)) journey.checks.push(subId);
  const idx = Math.max(0, JOURNEY_STEPS.findIndex((s) => s.status === journey.status));
  const step = JOURNEY_STEPS[idx];
  if (step && step.subs.every((id) => journey.checks.includes(id))) {
    const next = JOURNEY_STEPS[idx + 1];
    if (next) journey.status = next.status;
  }
  journey.updated_at = now;
  journey.version = (journey.version || 1) + 1;
}

function notifyUsaTeam(ws, client, extra, now) {
  let items = [];
  try {
    const quote = (ws.quoteRequests || []).find((q) => q.client_id === client.id && q.status === "accepted");
    items = JSON.parse(quote?.line_items_json || "[]");
  } catch {
    items = [];
  }
  const summary = {
    client: client.name,
    email: client.email,
    phone: client.phone,
    city: client.city || "",
    build: items.map((i) => i.name).join(" · "),
    ...extra,
  };
  const emails = usaPoAddresses(ws.automation.usaEmails);
  for (const to of emails) enqueue(ws, "email.usa-po", { to, ...summary }, now);
  if (ws.automation.usaWhatsapp) enqueue(ws, "whatsapp.usa-po", { to: ws.automation.usaWhatsapp, ...summary }, now);
}

function sessionClient(req, ws) {
  ensureAutomation(ws);
  const token = cookie(req, "cn_session");
  if (!token) return null;
  const session = ws.sessions.find((s) => s.token === token && Date.parse(s.expires_at) > Date.now());
  if (!session) return null;
  return ws.clients.find((c) => c.id === session.clientId) || null;
}

function issueOtp(ws, client, channel, now) {
  const recent = ws.otps.find((o) => o.phone === client.phone && Date.parse(o.created_at) > Date.now() - 60_000);
  if (recent) throw new Error("Wait a minute before requesting another code.");
  const code = String(100000 + Math.floor(Math.random() * 900000));
  const hash = createHash("sha256").update(code).digest("hex");
  ws.otps = ws.otps.filter((o) => o.phone !== client.phone);
  ws.otps.unshift({
    phone: client.phone,
    clientId: client.id,
    hash,
    channel: channel === "sms" ? "sms" : "whatsapp",
    attempts: 0,
    created_at: now,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });
  enqueue(ws, channel === "sms" ? "sms.otp" : "whatsapp.otp", { to: client.phone, clientId: client.id }, now);
  const smsLive = !!(process.env.SMS_API_KEY || process.env.WHATSAPP_TOKEN);
  return { code: smsLive ? "" : code, channel: channel === "sms" ? "sms" : "whatsapp" };
}

function setSession(res, token) {
  res.setHeader("Set-Cookie", `cn_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`);
}

function invoiceBalance(doc, receipts) {
  const paid = (receipts || []).filter((r) => r.document_id === doc.id).reduce((n, r) => n + r.amount_cents, 0);
  return Math.max(0, doc.amount_cents + doc.tax_cents - paid);
}

function maybeStartConfirmedOrder(ws, client, now) {
  ensureAutomation(ws);
  const accepted = (ws.quoteRequests || []).some((q) => q.client_id === client.id && q.status === "accepted");
  const invoices = (ws.documents || []).filter((d) => d.client_id === client.id && d.kind === "invoice" && d.status === "issued");
  const paidInvoice = invoices.find((d) => invoiceBalance(d, ws.receipts) === 0 && d.amount_cents + d.tax_cents > 0);
  if (!accepted || !paidInvoice) return;
  if (ws.journeys.some((j) => j.client_id === client.id && j.invoice_id === paidInvoice.id)) return;
  if (ws.automation.autoOpenJourneyOnPayment === false) return;
  const quote = ws.quoteRequests.find((q) => q.client_id === client.id && q.status === "accepted");
  const journey = {
    id: randomUUID(),
    client_id: client.id,
    invoice_id: paidInvoice.id,
    title: paidInvoice.description || `Order ${paidInvoice.number}`,
    status: "Journey begun",
    travel_date: "",
    dealer_name: "",
    serials: "",
    checks: ["quote-accepted", "invoice-sent", "payment-received"],
    estimated_date: "",
    carrier: "",
    tracking_number: "",
    tracking_url: "",
    version: 1,
    created_at: now,
    updated_at: now,
  };
  ws.journeys.unshift(journey);
  ws.updates.unshift({
    id: randomUUID(),
    journey_id: journey.id,
    client_id: client.id,
    status: "Booking Confirmed",
    note: "Payment confirmed. This is a confirmed order. The USA team is not notified until staff send a purchase order.",
    author: "Custom Nation automation",
    created_at: now,
  });
  if (ws.automation.autoPaperworkOnPayment) {
    for (const item of [
      { title: "Copy of ID — required", kind: "id" },
      { title: "Competency certificate (this firearm class) — required", kind: "competency" },
    ]) {
      const exists = ws.paperwork.some((p) => p.client_id === client.id && p.kind === item.kind);
      if (!exists) {
        ws.paperwork.unshift({
          id: randomUUID(),
          client_id: client.id,
          title: item.title,
          kind: item.kind,
          note: "Non-negotiable. Until this is received, the import cannot move.",
          status: "requested",
          filename: "",
          created_at: now,
        });
      }
    }
  }
  enqueue(ws, "email.order-confirmed", { to: client.email, invoiceId: paidInvoice.id, quoteId: quote?.id }, now);
}

function applyQuotedAutomation(ws, quote, now) {
  ensureAutomation(ws);
  const client = ws.clients.find((c) => c.id === quote.client_id || c.email === quote.email);
  if (!client) return;
  let items = [];
  try {
    items = JSON.parse(quote.line_items_json);
  } catch {
    items = [];
  }
  if (ws.automation.autoPublishQuoteDocument) {
    const number = `Q-${quote.id.slice(0, 8).toUpperCase()}`;
    const already = ws.documents.find((d) => d.number === number);
    const description = items.map((i) => i.name).join(" · ") || "Rifle configuration";
    if (already) {
      already.amount_cents = quote.total_cents || 0;
      already.description = description;
      already.quote_id = quote.id;
      already.status = "issued";
      already.issued_at = now;
    } else {
      ws.documents.unshift({
        id: randomUUID(),
        client_id: client.id,
        quote_id: quote.id,
        kind: "quotation",
        number,
        description,
        amount_cents: quote.total_cents || 0,
        tax_cents: 0,
        status: "issued",
        due_date: "",
        bank_snapshot: "",
        created_at: now,
        issued_at: now,
      });
    }
  }
  enqueue(ws, "email.quote-sent", { to: quote.email, quoteId: quote.id }, now);
}

function applyAcceptedAutomation(ws, quote, now) {
  ensureAutomation(ws);
  const client = ws.clients.find((c) => c.id === quote.client_id || c.email === quote.email);
  if (!client) return;
  if (ws.automation.invoiceOnAccepted === false) return;
  if (ws.automation.invoiceSkipZero !== false && !(quote.total_cents > 0)) return;
  const number = `INV-${quote.id.slice(0, 8).toUpperCase()}`;
  if (ws.documents.some((d) => d.number === number)) return;
  let items = [];
  try {
    items = JSON.parse(quote.line_items_json);
  } catch {
    items = [];
  }
  const invoice = {
    id: randomUUID(),
    client_id: client.id,
    quote_id: quote.id,
    kind: "invoice",
    number,
    description: items.map((i) => i.name).join(" · ") || "Rifle configuration",
    amount_cents: quote.total_cents || 0,
    tax_cents: 0,
    status: "issued",
    due_date: "",
    bank_snapshot: "",
    created_at: now,
    issued_at: now,
  };
  ws.documents.unshift(invoice);
  if (ws.automation.invoiceQueueEmail !== false) {
    enqueue(ws, "email.invoice", { to: quote.email, invoiceId: invoice.id, number }, now);
  }
  maybeStartConfirmedOrder(ws, client, now);
}

function handleContent(req, res) {
  if (req.method === "GET") {
    const ledger = readJson(CMS_FILE);
    const records = ledger.records.map(publicRecord);
    const listed = new Set(records.filter((row) => row.kind === "hotspot-banner").map((row) => row.slug));
    for (const banner of hotspotSeedBanners()) {
      if (listed.has(banner.slug)) continue;
      records.push(
        publicRecord({
          kind: "hotspot-banner",
          slug: banner.slug,
          revision: 0,
          draft: banner,
          published: banner,
          updated_at: "",
        }),
      );
    }
    send(res, 200, {
      records,
      user: req.customNationStaff,
    });
    return;
  }
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((action) => {
      const ledger = readJson(CMS_FILE);
      const idx = ledger.records.findIndex((row) => row.kind === action.kind && row.slug === action.slug);
      const old = idx >= 0 ? ledger.records[idx] : null;
      if ((old?.revision ?? 0) !== action.revision) {
        send(res, 409, { error: "Another editor saved a newer version. Reopen the entry." });
        return;
      }
      const now = new Date().toISOString();
      const revision = (action.revision || 0) + 1;
      if (action.action === "save") {
        const seed = action.kind === "hotspot-banner" ? hotspotSeedBanners().find((banner) => banner.slug === action.slug) : null;
        const row = {
          kind: action.kind,
          slug: action.slug,
          revision,
          status: "draft",
          published: old?.published || seed || null,
          draft: action.content,
          updated_at: now,
        };
        if (idx >= 0) ledger.records[idx] = { ...old, ...row };
        else ledger.records.unshift(row);
      } else if (action.action === "publish" && old) {
        old.published = old.draft;
        old.status = "published";
        old.revision = revision;
        old.updated_at = now;
      } else if (action.action === "unpublish" && old) {
        old.published = null;
        old.status = "draft";
        old.revision = revision;
        old.updated_at = now;
      }
      writeJson(CMS_FILE, ledger);
      writePublishedSite(ledger, action.kind);
      send(res, 200, { ok: true, revision });
    })
    .catch((error) => send(res, 400, { error: error.message }));
}

function handleQuote(req, res) {
  if (req.method === "GET") {
    const cat = publishedCatalogue();
    const ws = readJson(WS_FILE);
    send(res, 200, { ...cat, terms: ws.terms || cat.terms });
    return;
  }
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((json) => {
      const ws = readJson(WS_FILE);
      ensureAutomation(ws);
      const now = new Date().toISOString();
      if (json.action === "update-status") {
        const quote = ws.quoteRequests.find((q) => q.id === json.id);
        if (!quote) {
          send(res, 404, { error: "Quote not found." });
          return;
        }
        if (!["new", "reviewing", "quoted", "accepted", "closed"].includes(json.status)) {
          send(res, 400, { error: "Choose a valid quote status." });
          return;
        }
        quote.status = json.status;
        quote.version += 1;
        quote.updated_at = now;
        if (json.totalCents != null && json.totalCents !== "") {
          const cents = Math.round(Number(json.totalCents) || 0);
          quote.total_cents = Number.isFinite(cents) && cents > 0 ? cents : 0;
        }
        if (json.status === "quoted") applyQuotedAutomation(ws, quote, now);
        if (json.status === "accepted") applyAcceptedAutomation(ws, quote, now);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (json.website) {
        send(res, 200, { ok: true, id: "received" });
        return;
      }
      if (json.markSent === true) {
        send(res, 400, {
          error: "Quotes stay on-site until the client is registered and signed in.",
          code: "MARK_SENT_LOCKED",
        });
        return;
      }
      const session = sessionClient(req, ws);
      if (!session || !session.phone_verified) {
        send(res, 401, { error: "Register and verify your mobile before requesting a quote.", code: "CLIENT_SIGNIN_REQUIRED" });
        return;
      }
      if (json.source === "brand-tile") {
        const tileLines = canonicalBrandTileLines(json.lines);
        if (!tileLines.length) {
          send(res, 400, {
            error: "This product tile has no company-2 SKU.",
            code: "BRAND_TILE_SKU_REQUIRED",
          });
          return;
        }
        const fullName = session.name;
        const email = session.email;
        const phone = session.phone;
        let client = ws.clients.find((c) => c.email === email);
        if (!client) {
          client = { id: randomUUID(), name: fullName, email, phone, created_at: now };
          ws.clients.push(client);
        }
        const id = randomUUID();
        const quote = {
          id,
          kind: "brand-tile",
          status: "new",
          full_name: fullName,
          email,
          phone,
          message: String(json.message || "").trim(),
          spec_family: brandSlugForTileCode(tileLines[0].code) || "",
          selection_json: JSON.stringify({ source: "brand-tile", lines: tileLines }),
          line_items_json: JSON.stringify(tileLines),
          total_cents: 0,
          currency: "ZAR",
          client_id: client.id,
          version: 1,
          created_at: now,
          updated_at: now,
        };
        ws.quoteRequests.unshift(quote);
        ws.audit.unshift({
          id: randomUUID(),
          actor: email,
          action: "Brand tile quote request received",
          target_id: id,
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id, totalCents: 0 });
        return;
      }
      if (json.source === "shelf") {
        const shelfLine = canonicalShelfQuoteLine(json.lines);
        if (!shelfLine) {
          send(res, 400, {
            error: "This product is not available to quote.",
            code: "SHELF_SKU_REQUIRED",
          });
          return;
        }
        const fullName = session.name;
        const email = session.email;
        const phone = session.phone;
        let client = ws.clients.find((c) => c.email === email);
        if (!client) {
          client = { id: randomUUID(), name: fullName, email, phone, created_at: now };
          ws.clients.push(client);
        }
        const id = randomUUID();
        const quote = {
          id,
          kind: "shelf",
          status: "new",
          full_name: fullName,
          email,
          phone,
          message: String(json.message || "").trim(),
          spec_family: shelfSpecFamily(json.specFamily),
          selection_json: JSON.stringify({ source: "shelf", lines: [shelfLine] }),
          line_items_json: JSON.stringify([shelfLine]),
          total_cents: 0,
          currency: "ZAR",
          client_id: client.id,
          version: 1,
          created_at: now,
          updated_at: now,
        };
        ws.quoteRequests.unshift(quote);
        ws.audit.unshift({
          id: randomUUID(),
          actor: email,
          action: "Shelf quote request received",
          target_id: id,
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id, totalCents: 0 });
        return;
      }
      if (json.source === "hardy-house") {
        const lines = Array.isArray(json.lines)
          ? json.lines
              .filter((row) => row && row.name)
              .map((row) => ({ name: String(row.name), qty: 1 }))
          : [];
        if (!lines.length) {
          send(res, 400, { error: "Choose the rifle model." });
          return;
        }
        const fullName = session.name;
        const email = session.email;
        const phone = session.phone;
        let client = ws.clients.find((c) => c.email === email);
        if (!client) {
          client = { id: randomUUID(), name: fullName, email, phone, created_at: now };
          ws.clients.push(client);
        }
        const id = randomUUID();
        const quote = {
          id,
          kind: "hardy-house",
          status: "new",
          full_name: fullName,
          email,
          phone,
          message: String(json.message || "").trim(),
          spec_family: "hardy",
          selection_json: JSON.stringify({ source: "hardy-house", lines }),
          line_items_json: JSON.stringify(lines),
          total_cents: 0,
          currency: "ZAR",
          client_id: client.id,
          version: 1,
          created_at: now,
          updated_at: now,
        };
        ws.quoteRequests.unshift(quote);
        ws.audit.unshift({
          id: randomUUID(),
          actor: email,
          action: "Hardy quote request received",
          target_id: id,
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id, totalCents: 0 });
        return;
      }
      const fullName = session.name;
      const email = session.email;
      const phone = session.phone;
      const message = String(json.message || "").trim();
      if (!json.acceptTerms || !fullName || !email || !phone) {
        send(res, 400, { error: "Please complete the quote form." });
        return;
      }
      const open = ws.quoteRequests.find((q) => q.email === email && ["new", "reviewing"].includes(q.status));
      if (open) {
        send(res, 429, { error: "You already have a quote request with us. We’ll be in touch." });
        return;
      }

      let specFamily = json.specFamily === "rimfire" ? "rimfire" : "centrefire";
      let lineItems = [];
      let selection = {};
      let totalCents = 0;

      if (json.build && typeof json.build === "object") {
        const b = json.build;
        const stockOk =
          b.stockFamily === "grayboe"
            ? Boolean(b.stockModel && b.stockColour)
            : b.stockFamily === "hardy"
              ? Boolean(b.stockModel)
              : b.stockFamily === "xylo" || b.stockFamily === "warrior";
        const actionOk = Boolean(b.actionBrand && b.actionModel && b.actionLength && b.actionHand && b.actionBoltFace);
        const barrelOk = b.barrelBrand === "ibi" ? Boolean(b.barrelFamily && b.barrelContour && b.barrelLength && b.barrelCalibre && b.barrelThread) : Boolean(b.barrelBrand);
        const triggerOk = b.triggerKind === "diamond" ? Boolean(b.triggerLever) : Boolean(String(b.triggerOtherBrand || "").trim() && String(b.triggerOtherModel || "").trim());
        if (!stockOk || !actionOk || !barrelOk || !triggerOk) {
          send(res, 400, { error: "Finish the required steps before submitting." });
          return;
        }
        if (b.barrelFamily === "rimfire" || b.barrelCalibre === "22 LR") specFamily = "rimfire";
        const incoming = Array.isArray(json.lines) ? json.lines : [];
        lineItems = incoming
          .filter((row) => row && row.name)
          .map((row) => ({ slug: String(row.stepKey || "build"), name: String(row.name), stepKey: String(row.stepKey || "build"), sku: "", priceCents: 0, currency: "ZAR" }));
        if (!lineItems.length) {
          send(res, 400, { error: "Finish the required steps before submitting." });
          return;
        }
        selection = { build: b, specFamily };
        totalCents = 0;
      } else {
        const optionSlugs = Array.isArray(json.optionSlugs) ? json.optionSlugs : [];
        specFamily = json.specFamily === "centrefire" ? "centrefire" : json.specFamily === "rimfire" ? "rimfire" : "";
        if (!specFamily || !optionSlugs.length) {
          send(res, 400, { error: "Please complete the quote form." });
          return;
        }
        const validated = validateSelection({ optionSlugs, specFamily }, publishedCatalogue());
        if (!validated.ok) {
          send(res, validated.status || 400, { error: validated.error });
          return;
        }
        lineItems = validated.lineItems;
        totalCents = validated.totalCents;
        selection = { optionSlugs, specFamily };
      }

      const hash = createHash("sha256")
        .update(JSON.stringify({ selection, email, phone, fullName, message, totalCents }))
        .digest("hex");
      const existing = ws.quoteRequests.find((q) => q.payload_hash === hash);
      if (existing) {
        send(res, 200, { ok: true, id: existing.id, duplicate: true, totalCents: existing.total_cents });
        return;
      }
      let client = ws.clients.find((c) => c.email === email);
      if (!client) {
        client = { id: randomUUID(), name: fullName, email, phone, created_at: now };
        ws.clients.push(client);
      }
      const id = randomUUID();
      const quote = {
        id,
        kind: "rifle-configurator",
        status: "new",
        full_name: fullName,
        email,
        phone,
        message,
        spec_family: specFamily,
        selection_json: JSON.stringify(selection),
        line_items_json: JSON.stringify(lineItems),
        total_cents: totalCents,
        currency: "ZAR",
        client_id: client.id,
        payload_hash: hash,
        version: 1,
        created_at: now,
        updated_at: now,
      };
      ws.quoteRequests.unshift(quote);
      ws.audit.unshift({ id: randomUUID(), actor: email, action: "Rifle quote request received", target_id: id, created_at: now });
      enqueue(ws, "email.quote-received", { to: email, quoteId: id, name: fullName }, now);
      writeJson(WS_FILE, ws);
      send(res, 200, { ok: true, id, totalCents: quote.total_cents });
    })
    .catch((error) => send(res, 400, { error: error.message }));
}

function clientSlice(ws, client) {
  return {
    user: publicClient(client),
    journeys: ws.journeys.filter((j) => j.client_id === client.id),
    updates: ws.updates.filter((u) => u.client_id === client.id),
    documents: ws.documents.filter((d) => d.client_id === client.id),
    receipts: ws.receipts,
    messages: ws.messages.filter((m) => m.client_id === client.id),
    paperwork: (ws.paperwork || []).filter((p) => p.client_id === client.id),
    quoteRequests: ws.quoteRequests.filter((q) => q.client_id === client.id || q.email === client.email),
    clients: [],
    audit: [],
  };
}


async function deliverQueuedMail(ws, now) {
  for (const job of ws.outbox.filter((j) => j.status === "queued")) {
    if (job.type.startsWith("quickbooks.")) {
      job.status = "blocked";
      job.error = "QuickBooks is not connected.";
    } else if (job.type === "email.usa-po") {
      const sent = await deliverUsaPoEmail({
        apiKey: process.env.HOSTINGER_AGENTIC_EMAIL_API_KEY,
        mailboxResourceId: process.env.HOSTINGER_MAILBOX_RESOURCE_ID,
        payload: job.payload || {},
      });
      if (sent.ok) {
        job.status = "done";
        job.error = "";
        job.note = sent.note || "";
      } else {
        job.status = "blocked";
        job.error = sent.error;
      }
    } else if (job.type.startsWith("email.")) {
      job.status = "blocked";
      job.error = "Email delivery is not connected yet.";
    } else if (job.type.startsWith("whatsapp.") || job.type.startsWith("sms.")) {
      job.status = "blocked";
      job.error = "WhatsApp / SMS is not connected yet.";
    }
    job.updated_at = now;
  }
}

function handleWorkspace(req, res) {
  const url = new URL(req.url || "/", "http://local");
  const ws = readJson(WS_FILE);
  ensureAutomation(ws);
  if (req.method === "GET") {
    const email = String(url.searchParams.get("email") || "").toLowerCase();
    const staff =
      url.searchParams.get("view") === "staff" ||
      url.searchParams.get("staff") === "1" ||
      url.searchParams.get("staff") === "true";
    const documentId = String(url.searchParams.get("document") || "").trim();
    if (documentId) {
      const doc = (ws.documents || []).find((d) => d.id === documentId);
      if (!doc) {
        send(res, 404, { error: "Document not found." });
        return;
      }
      const client = (ws.clients || []).find((c) => c.id === doc.client_id);
      send(res, 200, {
        document: doc,
        receipts: (ws.receipts || []).filter((r) => r.document_id === doc.id),
        clientName: client?.name || "Private client",
      });
      return;
    }
    if (staff) {
      send(res, 200, { ...ws, terms: ws.terms || "", user: req.customNationStaff });
      return;
    }
    const client = ws.clients.find((c) => c.email === email) || (email ? null : ws.clients[0]);
    if (!client) {
      send(res, 404, { error: "No client space for that email." });
      return;
    }
    send(res, 200, clientSlice(ws, client));
    return;
  }
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((json) => {
      const now = new Date().toISOString();
      const action = json.action;
      if (action === "save-terms") {
        ws.terms = String(json.terms || "");
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "save-automation") {
        Object.assign(ws.automation, {
          autoOpenJourneyOnPayment: json.autoOpenJourneyOnPayment !== false,
          autoPaperworkOnPayment: json.autoPaperworkOnPayment !== false,
          autoPublishQuoteDocument: json.autoPublishQuoteDocument !== false,
          autoQueueQuickBooks: !!json.autoQueueQuickBooks,
          invoiceOnAccepted: json.invoiceOnAccepted !== false,
          invoiceSkipZero: json.invoiceSkipZero !== false,
          invoiceTaxPercent: Math.max(0, Number(json.invoiceTaxPercent || 0)),
          invoiceDueDays: Math.max(0, Number(json.invoiceDueDays || 0)),
          invoiceQueueQuickBooks: !!json.invoiceQueueQuickBooks,
          invoiceQueueEmail: json.invoiceQueueEmail !== false,
          notifyUsaOnPaid: json.notifyUsaOnPaid !== false,
          usaEmails: String(json.usaEmails || "").trim().slice(0, 500),
          usaWhatsapp: String(json.usaWhatsapp || "").trim().slice(0, 40),
          usCatalogueKey: String(json.usCatalogueKey || "").trim().slice(0, 120),
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "save-quickbooks") {
        Object.assign(ws.quickbooks, {
          environment: "production",
          company: String(json.company || ""),
          realmId: String(json.realmId || ""),
          matchCustomersBy: json.matchCustomersBy || "email",
          createCustomerIfMissing: json.createCustomerIfMissing !== false,
          syncEstimateOnQuoted: json.syncEstimateOnQuoted !== false,
          syncInvoiceOnAccepted: json.syncInvoiceOnAccepted !== false,
          syncPaymentOnReceipt: !!json.syncPaymentOnReceipt,
          incomeAccount: String(json.incomeAccount || ""),
          itemName: String(json.itemName || "Custom rifle build"),
          taxCode: String(json.taxCode || ""),
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "process-outbox") {
        return deliverQueuedMail(ws, now).then(() => {
          writeJson(WS_FILE, ws);
          send(res, 200, { ok: true });
        });
      }
      if (action === "create-journey") {
        const client = ws.clients.find((c) => c.id === json.clientId);
        if (!client) {
          send(res, 400, { error: "Choose a registered client." });
          return;
        }
        const journey = {
          id: randomUUID(),
          client_id: client.id,
          title: String(json.title || "Order").trim(),
          status: "Booking Confirmed",
          checks: [],
          version: 1,
          created_at: now,
          updated_at: now,
        };
        ws.journeys.unshift(journey);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id: journey.id });
        return;
      }
      if (action === "update-journey") {
        const journey = ws.journeys.find((j) => j.id === json.id);
        if (!journey) {
          send(res, 404, { error: "Journey not found." });
          return;
        }
        const allowed = JOURNEY_STEPS.map((s) => s.status);
        if (json.status && !allowed.includes(json.status)) {
          send(res, 400, { error: "Choose a valid journey step." });
          return;
        }
        const note = String(json.note || "");
        if (/\bAWB\b|air\s*waybill/i.test(note)) {
          send(res, 400, { error: "Air waybills are not allowed on the client journey." });
          return;
        }
        if (json.status) journey.status = json.status;
        if (json.checkId) tickSub(journey, String(json.checkId), now);
        journey.travel_date = String(json.travelDate || journey.travel_date || "");
        journey.dealer_name = String(json.dealerName || journey.dealer_name || "");
        journey.serials = String(json.serials || journey.serials || "");
        journey.tracking_number = "";
        journey.tracking_url = "";
        journey.carrier = "";
        journey.updated_at = now;
        ws.updates.unshift({
          id: randomUUID(),
          journey_id: journey.id,
          client_id: journey.client_id,
          status: journey.status,
          note: note.trim() || "Status updated.",
          author: "Custom Nation staff",
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "create-document") {
        const client = ws.clients.find((c) => c.id === json.clientId);
        if (!client) {
          send(res, 400, { error: "Choose a registered client." });
          return;
        }
        const kinds = ["invoice", "quotation", "purchase-order", "usa-supplier-invoice", "paperwork-proof", "permit", "sap-217", "sap-271", "sap-350b", "motivation"];
        const kind = kinds.includes(json.kind) ? json.kind : "quotation";
        const doc = {
          id: randomUUID(),
          client_id: client.id,
          kind,
          number: String(json.number || "").trim() || `CN-${Date.now()}`,
          description: String(json.description || "").trim(),
          amount_cents: Number(json.amountCents || 0),
          tax_cents: Number(json.taxCents || 0),
          status: "issued",
          due_date: String(json.dueDate || ""),
          bank_snapshot: "",
          serials: String(json.serials || ""),
          created_at: now,
          issued_at: now,
        };
        ws.documents.unshift(doc);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id: doc.id });
        return;
      }
      if (action === "record-receipt") {
        const doc = ws.documents.find((d) => d.id === json.id);
        if (!doc || doc.kind !== "invoice") {
          send(res, 400, { error: "Choose an issued invoice." });
          return;
        }
        const amountCents = Number(json.amountCents || 0);
        if (!Number.isFinite(amountCents) || amountCents <= 0) {
          send(res, 400, { error: "Enter the amount received." });
          return;
        }
        ws.receipts.unshift({
          id: randomUUID(),
          document_id: doc.id,
          amount_cents: amountCents,
          reference: String(json.reference || "").trim(),
          actor: "Custom Nation staff",
          created_at: now,
        });
        const client = ws.clients.find((c) => c.id === doc.client_id);
        if (client) maybeStartConfirmedOrder(ws, client, now);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "accept-quote") {
        const user = sessionClient(req, ws);
        const quote = ws.quoteRequests.find((q) => q.id === json.quoteId);
        if (!quote || quote.status !== "quoted") {
          send(res, 400, { error: "There is no quote waiting for your acceptance." });
          return;
        }
        if (user && quote.email !== user.email && quote.client_id !== user.id) {
          send(res, 401, { error: "Sign in with your verified mobile first." });
          return;
        }
        quote.status = "accepted";
        quote.version += 1;
        quote.updated_at = now;
        applyAcceptedAutomation(ws, quote, now);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "send-purchase-order") {
        const journey = ws.journeys.find((j) => j.id === json.journeyId);
        if (!journey) {
          send(res, 404, { error: "Journey not found." });
          return;
        }
        const client = ws.clients.find((c) => c.id === journey.client_id);
        if (!client) {
          send(res, 400, { error: "Client not found." });
          return;
        }
        const po = {
          id: randomUUID(),
          client_id: client.id,
          kind: "purchase-order",
          number: `PO-${journey.id.slice(0, 8).toUpperCase()}`,
          description: journey.title,
          amount_cents: 0,
          tax_cents: 0,
          status: "issued",
          due_date: "",
          bank_snapshot: "",
          created_at: now,
          issued_at: now,
        };
        ws.documents.unshift(po);
        notifyUsaTeam(ws, client, { purchaseOrder: po.number, journey: journey.title }, now);
        tickSub(journey, "usa-order", now);
        ws.updates.unshift({
          id: randomUUID(),
          journey_id: journey.id,
          client_id: client.id,
          status: journey.status,
          note: "Purchase order sent to the USA team.",
          author: "Custom Nation staff",
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, id: po.id });
        return;
      }
      if (action === "record-usa-invoice") {
        const journey = ws.journeys.find((j) => j.id === json.journeyId);
        if (!journey) {
          send(res, 404, { error: "Journey not found." });
          return;
        }
        const serials = String(json.serials || "").trim();
        if (!serials) {
          send(res, 400, { error: "Enter the serial numbers from the USA invoice." });
          return;
        }
        journey.serials = serials;
        journey.updated_at = now;
        ws.documents.unshift({
          id: randomUUID(),
          client_id: journey.client_id,
          kind: "usa-supplier-invoice",
          number: String(json.number || "").trim() || `US-${Date.now()}`,
          description: `USA invoice · serials ${serials}`,
          amount_cents: Number(json.amountCents || 0),
          tax_cents: 0,
          status: "issued",
          due_date: "",
          bank_snapshot: "",
          serials,
          created_at: now,
          issued_at: now,
        });
        ws.updates.unshift({
          id: randomUUID(),
          journey_id: journey.id,
          client_id: journey.client_id,
          status: journey.status,
          note: `USA invoice captured. Serial numbers: ${serials}`,
          author: "Custom Nation staff",
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "message") {
        const client = ws.clients.find((c) => c.id === json.clientId || c.email === json.email);
        if (!client) {
          send(res, 400, { error: "Client not found." });
          return;
        }
        const direction = json.direction === "staff" ? "staff" : "client";
        ws.messages.push({
          id: randomUUID(),
          client_id: client.id,
          body: String(json.body || "").trim(),
          direction,
          author: direction === "staff" ? "Custom Nation staff" : client.name,
          created_at: now,
        });
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      if (action === "add-paperwork") {
        const client = ws.clients.find((c) => c.id === json.clientId || c.email === json.email);
        if (!client) {
          send(res, 400, { error: "Client not found." });
          return;
        }
        ws.paperwork.unshift({
          id: randomUUID(),
          client_id: client.id,
          title: String(json.title || "").trim() || "Document",
          kind: String(json.kind || "other"),
          note: String(json.note || "").trim(),
          status: json.status || "received",
          filename: String(json.filename || ""),
          created_at: now,
        });
        const map = { id: "id-upload", competency: "competency-upload", "dfo-proof": "dfo-proof" };
        const checkId = map[String(json.kind || "")];
        if (checkId && (json.status || "received") === "received") {
          for (const journey of ws.journeys.filter((j) => j.client_id === client.id)) {
            tickSub(journey, checkId, now);
          }
        }
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true });
        return;
      }
      send(res, 400, { error: "Unknown action." });
    })
    .catch((error) => send(res, 400, { error: error.message || "Please try again." }));
}

function handleAuth(req, res) {
  const url = new URL(req.url || "/", "http://local");
  const path = url.pathname;
  const ws = readJson(WS_FILE);
  ensureAutomation(ws);

  if (path === "/api/auth/me" && req.method === "GET") {
    const client = sessionClient(req, ws);
    send(res, 200, { user: client ? publicClient(client) : null });
    return;
  }
  if (path === "/api/auth/sign-out" && req.method === "POST") {
    const token = cookie(req, "cn_session");
    ws.sessions = ws.sessions.filter((s) => s.token !== token);
    writeJson(WS_FILE, ws);
    res.setHeader("Set-Cookie", "cn_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    send(res, 200, { ok: true });
    return;
  }
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((json) => {
      const now = new Date().toISOString();
      const channel = json.channel === "sms" ? "sms" : "whatsapp";
      const phone = saPhone(json.phone);
      if (path === "/api/auth/register") {
        const fullName = String(json.fullName || "").trim();
        const email = String(json.email || "").trim().toLowerCase();
        const city = String(json.city || "").trim();
        if (fullName.split(/\s+/).filter(Boolean).length < 2) throw new Error("Enter your full name.");
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new Error("Enter a real email address.");
        if (!phone) throw new Error("Enter a South African mobile number.");
        if (city.length < 2) throw new Error("Enter your city.");
        let client = ws.clients.find((c) => c.phone === phone || c.email === email);
        if (client?.phone_verified) throw new Error("This mobile is already registered. Sign in instead.");
        if (!client) {
          client = { id: randomUUID(), name: fullName, email, phone, city, phone_verified: false, created_at: now };
          ws.clients.push(client);
        } else {
          client.name = fullName;
          client.email = email;
          client.phone = phone;
          client.city = city;
        }
        const otp = issueOtp(ws, client, channel, now);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, previewCode: otp.code, channel: otp.channel });
        return;
      }
      if (path === "/api/auth/otp") {
        if (!phone) throw new Error("Enter a South African mobile number.");
        const client = ws.clients.find((c) => c.phone === phone);
        if (!client) throw new Error("No account for that number. Register first.");
        const otp = issueOtp(ws, client, channel, now);
        writeJson(WS_FILE, ws);
        send(res, 200, { ok: true, previewCode: otp.code, channel: otp.channel });
        return;
      }
      if (path === "/api/auth/verify") {
        if (!phone) throw new Error("Enter a South African mobile number.");
        const entered = String(json.code || "").replace(/\D/g, "");
        const otp = ws.otps.find((o) => o.phone === phone);
        if (!otp || Date.parse(otp.expires_at) < Date.now()) throw new Error("That code has expired. Request a new one.");
        otp.attempts += 1;
        if (otp.attempts > 5) throw new Error("Too many attempts. Request a new code.");
        const hash = createHash("sha256").update(entered).digest("hex");
        if (hash !== otp.hash) {
          writeJson(WS_FILE, ws);
          throw new Error("That code is not correct.");
        }
        const client = ws.clients.find((c) => c.id === otp.clientId);
        if (!client) throw new Error("Account not found.");
        client.phone_verified = true;
        client.phone = phone;
        ws.otps = ws.otps.filter((o) => o.phone !== phone);
        const token = randomUUID();
        ws.sessions.unshift({
          token,
          clientId: client.id,
          created_at: now,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });
        writeJson(WS_FILE, ws);
        setSession(res, token);
        send(res, 200, { ok: true, user: publicClient(client) });
        return;
      }
      send(res, 404, { error: "Not found." });
    })
    .catch((error) => send(res, 400, { error: error.message || "Please try again." }));
}

function handleCatalogueIngest(req, res) {
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((json) => {
      const ws = readJson(WS_FILE);
      const expected =
        process.env.US_CATALOGUE_KEY ||
        ws.automation?.usCatalogueKey ||
        "";
      const provided = String(req.headers["x-us-catalogue-key"] || json.apiKey || "").trim();
      if (!expected || provided !== expected) {
        send(res, 401, { error: "US catalogue key was not accepted." });
        return;
      }
      const products = Array.isArray(json.products) ? json.products : [];
      if (!products.length) {
        send(res, 400, { error: "Send a products array. Nothing was ingested." });
        return;
      }
      const ledger = readJson(CMS_FILE);
      const now = new Date().toISOString();
      let created = 0;
      let updated = 0;
      for (const raw of products) {
        const name = String(raw.name || "").trim();
        if (!name) continue;
        const slug = String(raw.slug || raw.sku || name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 100);
        if (!slug) continue;
        const draft = {
          slug,
          name,
          brand: String(raw.brand || raw.brandName || "").trim(),
          brandSlug: String(raw.brandSlug || "").trim(),
          category: String(raw.category || "US catalogue").trim() || "US catalogue",
          image: String(raw.image || "").trim(),
          width: Number(raw.width) || 1600,
          height: Number(raw.height) || 900,
          description: String(raw.description || "").trim(),
          editorial: String(raw.editorial || "").trim(),
          imageAlt: String(raw.imageAlt || name),
          imageKind: "product",
          imageDark: false,
          sku: String(raw.sku || "").trim(),
          source: "us-api",
        };
        const idx = ledger.records.findIndex((row) => row.kind === "collection" && row.slug === slug);
        if (idx >= 0) {
          const old = ledger.records[idx];
          ledger.records[idx] = {
            ...old,
            revision: (old.revision || 0) + 1,
            status: old.published ? "published" : "draft",
            draft,
            updated_at: now,
          };
          updated += 1;
        } else {
          ledger.records.unshift({
            kind: "collection",
            slug,
            revision: 1,
            status: "draft",
            published: null,
            draft,
            updated_at: now,
          });
          created += 1;
        }
      }
      writeJson(CMS_FILE, ledger);
      send(res, 200, {
        ok: true,
        created,
        updated,
        note: "Drafts only. Publish each product in Operations → Content to put it on the site.",
      });
    })
    .catch((error) => send(res, 400, { error: error.message || "Ingest failed." }));
}

function handleQuickBooks(req, res) {
  const url = new URL(req.url || "/", "http://local");
  const path = url.pathname;
  if (path === "/api/quickbooks/connect" && req.method === "GET") {
    const clientId = process.env.QBO_CLIENT_ID || "";
    if (!clientId) {
      send(res, 400, { error: "QuickBooks Client ID is not on the server yet." });
      return;
    }
    const redirect = process.env.QBO_REDIRECT_URI || "https://customnation.co.za/api/quickbooks/callback";
    const state = randomUUID();
    const loc = `${QBO_AUTHORIZE_URL}?client_id=${encodeURIComponent(clientId)}&response_type=code&scope=${encodeURIComponent(QBO_SCOPES)}&redirect_uri=${encodeURIComponent(redirect)}&state=${state}`;
    res.statusCode = 302;
    res.setHeader("Location", loc);
    res.end();
    return;
  }
  if (path === "/api/quickbooks/disconnect" && req.method === "POST") {
    try {
      writeFileSync(QBO_TOKEN_FILE, "{}\n");
    } catch {
      /* ignore */
    }
    const ws = readJson(WS_FILE);
    ensureAutomation(ws);
    ws.quickbooks.connected = false;
    writeJson(WS_FILE, ws);
    send(res, 200, { ok: true });
    return;
  }
  send(res, 404, { error: "Not found." });
}

function handleNewsletter(req, res) {
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return;
  }
  readBody(req)
    .then((json) => {
      const email = String(json.email || "")
        .trim()
        .toLowerCase();
      const name = String(json.name || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        send(res, 400, { error: "Enter a valid email address." });
        return;
      }
      const ws = readJson(WS_FILE);
      ws.subscribers = Array.isArray(ws.subscribers) ? ws.subscribers : [];
      if (ws.subscribers.some((row) => row.email === email)) {
        send(res, 200, { ok: true, existing: true });
        return;
      }
      ws.subscribers.unshift({
        id: randomUUID(),
        email,
        name,
        created_at: new Date().toISOString(),
      });
      writeJson(WS_FILE, ws);
      send(res, 200, { ok: true });
    })
    .catch((error) => send(res, 400, { error: error.message }));
}

/**
 * Dev mirror of the store and media APIs (server/store-api.ts, server/media-api.ts) on a local
 * SQLite D1 double in .local-data (never the live D1). Same handler code as the Worker.
 */
let devStoreDb = null;
async function devStoreD1() {
  if (!devStoreDb) {
    const { storeD1 } = await import("./d1-sqlite.mjs");
    mkdirSync(PRIVATE_DIR, { recursive: true });
    devStoreDb = await storeD1(join(PRIVATE_DIR, "store-dev.sqlite"));
  }
  return devStoreDb;
}

const devHits = new Map();
async function devLimit(key, limit, windowSeconds) {
  const bucket = `${key}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;
  const count = (devHits.get(bucket) || 0) + 1;
  devHits.set(bucket, count);
  if (count > limit) throw Object.assign(new Error("Too many requests."), { status: 429 });
}

function rawBody(req, max = 2_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > max) {
        reject(new Error("Request is too large."));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function handleDevStoreOrMedia(server, req, res, path) {
  const method = req.method || "GET";
  const body = method === "GET" || method === "HEAD" ? undefined : await rawBody(req);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
    else if (value !== undefined) headers.set(key, value);
  }
  const request = new Request(new URL(req.url || "/", "http://127.0.0.1"), { method, headers, body });
  const db = await devStoreD1();
  const staff = req.customNationStaff || null;
  let response = null;
  if (path === "/api/media" || path.startsWith("/images/uploads/")) {
    const { handleMediaApi } = await server.ssrLoadModule("/server/media-api.ts");
    response = await handleMediaApi(path, request, staff, db);
  } else {
    const { handleStoreApi } = await server.ssrLoadModule("/server/store-api.ts");
    response = await handleStoreApi(path, request, { db, staff, limit: devLimit, clientKey: "dev" });
  }
  if (!response) return false;
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
  return true;
}

export function cmsApiPlugin() {
  return {
    name: "custom-nation-cms-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || "").split("?")[0];
        if (path === "/robots.txt" || path === "/sitemap.xml" || path === "/news-sitemap.xml") {
          void serveSeoDocument(server, path, res);
          return;
        }
        if (path === "/api/store" || path.startsWith("/api/store/") || path === "/api/media" || path.startsWith("/images/uploads/")) {
          handleDevStoreOrMedia(server, req, res, path)
            .then((handled) => {
              if (!handled) next();
            })
            .catch((error) => send(res, 500, { error: error instanceof Error ? error.message : "Unavailable." }));
          return;
        }
        try {
          if (path === "/api/public/content" && (req.method || "GET") === "GET") {
            const ledger = readJson(CMS_FILE);
            send(res, 200, { hotspotBanners: mergedHotspotBanners(ledger) });
            return;
          }
          if (path === "/api/content") {
            handleContent(req, res);
            return;
          }
          if (path === "/api/catalogue/ingest") {
            handleCatalogueIngest(req, res);
            return;
          }
          if (path === "/api/newsletter") {
            handleNewsletter(req, res);
            return;
          }
          if (path === "/api/quote") {
            handleQuote(req, res);
            return;
          }
          if (path === "/api/usa/prices") {
            if ((req.method || "GET") !== "GET") {
              send(res, 405, { error: "Method not allowed." });
              return;
            }
            readDevUsaPrices()
              .then((result) => send(res, result.status, result.body))
              .catch(() =>
                send(res, 503, {
                  ok: false,
                  currency: "ZAR",
                  items: [],
                  error: "Live prices are unavailable.",
                }),
              );
            return;
          }
          if (path === "/api/usa/setup") {
            handleDevUsaSetup(req).then((result) => send(res, result.status, result.body));
            return;
          }
          if (path === "/api/usa/search") {
            if ((req.method || "GET") !== "GET") {
              send(res, 405, { ok: false, error: "Method not allowed." });
              return;
            }
            handleDevUsaSearch(req).then((result) => send(res, result.status, result.body));
            return;
          }
          if (path === "/api/workspace") {
            handleWorkspace(req, res);
            return;
          }
          if (path === "/api/prices") {
            const method = req.method || "GET";
            (method === "POST" ? readBody(req) : Promise.resolve({}))
              .then((body) => {
                const result = devPricesResult(method, body, req.customNationStaff);
                send(res, result.status, result.body);
              })
              .catch((error) => send(res, 400, { error: error.message }));
            return;
          }
          if (path.startsWith("/api/auth/")) {
            handleAuth(req, res);
            return;
          }
          if (path.startsWith("/api/quickbooks/")) {
            handleQuickBooks(req, res);
            return;
          }
        } catch (error) {
          send(res, 500, { error: error instanceof Error ? error.message : "Unavailable." });
          return;
        }
        next();
      });
    },
  };
}

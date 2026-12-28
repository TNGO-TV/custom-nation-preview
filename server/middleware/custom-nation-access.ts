import { COMING_SOON_ONLY, isStaffPreviewOnlyPath, PREVIEW_SITE } from "../../src/lib/coming-soon-gate";
import * as cloudflareWorkers from "cloudflare:workers";
import { env } from "cloudflare:workers";
import { accessResponse, staffUser } from "../../scripts/staff-access.mjs";
import {
  boundedJson,
  discardRequestBody,
  CmsError,
  mutateContent,
  readWorkspace,
} from "../../scripts/cms-store.ts";
import { editorialSeeds } from "../editorial";
import { publicPublishedContent } from "../public-content";
import { staffEnvironment } from "../staff-env";
import { mutateWorkspace, readStaffWorkspace } from "../workspace-store";
import { WorkspaceConflictError } from "../workspace-row";
import { handleQuoteApi } from "../quote-api";
import { handleClientAuthApi } from "../client-auth-api";
import { handleUsaPricesApi } from "../usa-prices-api";
import { handleUsaSearchApi, handleUsaSetupApi } from "../usa-search-api";
import { handleGoCustomPricesApi } from "../go-custom-api";
import { handlePricesApi } from "../prices-api";
import { handleNewsletterApi } from "../newsletter-api";
import { handleClientPortalApi } from "../client-portal-api";
import { handleLandedCostApi } from "../landed-cost-api";
import { handleMediaApi } from "../media-api";
import { handleStoreApi } from "../store-api";
import { handleOperationsApi } from "../operations-api";
import { handleCmsV2Api } from "../cms-v2";
import { handleSyndicationApi } from "../syndication-api";
import { clientIp, hit } from "../rate-limit";
import { handleNewsApi, publishedArticles } from "../news-api";
import { handleNewsImportApi, newsSitemap, notionConfigured, runNotionImport, syncDue } from "../notion-import";
import { publicSitemapXml, SITEMAP_REVISION } from "../../src/lib/sitemap";
import { comingSoonSitemapXml, emptyNewsSitemapXml, robotsTxt } from "../../src/lib/public-seo";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
// Keep case variants of account and staff paths outside the public edge cache.
function privateDocument(path: string) {
  return /^\/(?:account|operations)(?:\/|$)/i.test(path);
}

function protectDocument(request: Request, result: Response) {
  let path: string;
  try {
    path = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return result; // Preserve the access gate's malformed-path response.
  }
  if (!privateDocument(path)) return result;
  // Redirects can have immutable headers. Keep the status, location and body.
  const response = new Response(result.body, result);
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("x-content-type-options", "nosniff");
  if (response.headers.get("referrer-policy")?.trim().toLowerCase() !== "no-referrer") {
    response.headers.set("referrer-policy", "same-origin");
  }
  // Additional policies are cumulative. Do not replace a stricter application policy.
  response.headers.append("content-security-policy", "base-uri 'self'");
  return response;
}

export default async function customNationAccess(
  event: { req: Request },
  next: () => unknown,
) {
  try {
    const result = await handleRequest(event, next);
    return result instanceof Response && (event.req.method === "GET" || event.req.method === "HEAD")
      ? protectDocument(event.req, result)
      : result;
  } finally {
    await discardRequestBody(event.req);
  }
}

/**
 * Start a Notion → News import in the background when one is due (at most every 15 minutes).
 * The response never waits for it. GitHub Actions calls /api/news every 30 minutes as the timer.
 */
function queueNotionSync() {
  if (!notionConfigured(env)) return;
  const waitUntil = (cloudflareWorkers as { waitUntil?: (promise: Promise<unknown>) => void }).waitUntil;
  if (typeof waitUntil !== "function") return;
  waitUntil(
    syncDue(env.DB)
      .then((due) => (due ? runNotionImport(env.DB, env) : null))
      .catch(() => null),
  );
}

/**
 * Old site URLs Google still has indexed (seen 25 Nov 2026), matched case-insensitively,
 * sent permanently to the page that replaced them so their rankings carry over.
 */
const LEGACY_REDIRECTS: Record<string, string> = {
  "/connect": "/contact",
  "/optics": "/brands/falcon-optics",
  "/barreled-actions": "/go-custom/barreled-actions",
  "/barrelled-actions": "/go-custom/barreled-actions",
  "/precision-actions": "/go-custom/actions",
  "/ibi-barrelled-actions": "/brands/international-barrels",
  "/ibi-barreled-actions": "/brands/international-barrels",
  "/quote-ibi-barrelled-action": "/brands/international-barrels",
  "/quote-american-rifle-co": "/brands/american-rifle-company",
  // Search Console 404 list (6 Dec 2026) + canonical terms consolidation.
  "/about-us": "/about",
  "/hardy-rifle": "/brands/hardy",
  "/quote-hardy-rifle": "/brands/hardy",
  "/grayboe": "/brands/grayboe",
  "/ibi": "/brands/international-barrels",
  "/ibi-precision-barrels": "/brands/international-barrels",
  "/quote-ibi-rimfire-barrel": "/brands/international-barrels",
  "/gallery/ibi-barrel-specifications-custom-nation.pdf": "/brands/international-barrels",
  "/borden-accuracy": "/go-custom/actions",
  "/custom-nation-precision-rifle-works": "/customise",
  "/rifle-components": "/customise",
  "/collection": "/",
  "/terms-of-use": "/terms",
};

const APEX = "https://customnation.co.za";

/**
 * TanStack route ids ("/brands_/$slug", "/go-custom_/actions") sit in the page's inline router manifest and
 * Google crawls them as links. Send each to the real page: drop the trailing "_" and stop at the first "$param".
 * The hidden store keeps its plain 404 (no redirect hints that it exists).
 */
function routeIdPath(pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const segments = decoded.split("/").filter(Boolean);
  if (!segments.some((seg) => seg.startsWith("$") || (seg.length > 1 && seg.endsWith("_")))) return null;
  const first = segments[0].replace(/_$/, "");
  if (first === "store" || first === "api" || first === "auth" || segments[0].startsWith("_")) return null;
  const kept: string[] = [];
  for (const seg of segments) {
    if (seg.startsWith("$")) break;
    kept.push(seg.replace(/_+$/, ""));
  }
  const clean = "/" + kept.filter(Boolean).join("/");
  return /^\/[A-Za-z0-9/_-]*$/.test(clean) ? clean : null;
}

/** Permanent redirects for old URLs, www/http host canonicalization, and trailing slashes. */
export function permanentRedirect(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  const raw = url.pathname;
  // Collapse leading slashes too: "//evil.com/" must never become a protocol-relative Location.
  const trimmed = "/" + raw.replace(/^\/+/, "").replace(/\/+$/, "");
  const legacy = LEGACY_REDIRECTS[trimmed.toLowerCase()];
  const target = legacy ?? routeIdPath(trimmed);
  const host = url.hostname.toLowerCase();
  const forceApex =
    host === "www.customnation.co.za" ||
    (host === "customnation.co.za" && url.protocol === "http:");
  if (target) {
    return new Response(null, { status: 301, headers: { location: (forceApex ? APEX : "") + target + url.search } });
  }
  if (forceApex) {
    return new Response(null, { status: 301, headers: { location: APEX + trimmed + url.search } });
  }
  if (raw !== "/" && raw.endsWith("/") && !raw.startsWith("/api/") && !raw.startsWith("/auth/") && !raw.startsWith("/_")) {
    return new Response(null, { status: 301, headers: { location: trimmed + url.search } });
  }
  return null;
}

async function handleRequest(event: { req: Request }, next: () => unknown) {
  const request = event.req;
  const moved = permanentRedirect(request);
  if (moved) return moved;
  const authEnv = staffEnvironment();
  const response = await accessResponse(request, { env: authEnv });
  if (response) return response;
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") ||
    "/";
  if (path === "/api/auth" || path.startsWith("/api/auth/")) {
    return handleClientAuthApi(env.DB, request);
  }
  {
    const portal = await handleClientPortalApi(env.DB, request, path);
    if (portal) return portal;
  }
  if (path === "/api/news") {
    queueNotionSync();
    const news = await handleNewsApi(path, request);
    if (news) return news;
  }
  if (path === "/api/news/import") {
    return handleNewsImportApi(request, staffUser(request, authEnv), env.DB, env);
  }
  if (path === "/robots.txt" && (request.method === "GET" || request.method === "HEAD")) {
    return new Response(robotsTxt(), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=300",
      },
    });
  }
  if ((path === "/sitemap.xml" || path === "/news-sitemap.xml") && (request.method === "GET" || request.method === "HEAD")) {
    if (COMING_SOON_ONLY) {
      const body = path === "/sitemap.xml" ? comingSoonSitemapXml(SITEMAP_REVISION) : emptyNewsSitemapXml();
      return new Response(body, {
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" },
      });
    }
    try {
      const articles = await publishedArticles();
      let cmsSpecials: { slug: string; updatedAt?: string }[] = [];
      if (path === "/sitemap.xml") {
        try {
          const { loadPublishedCmsBundle } = await import("../cms-v2");
          const bundle = await loadPublishedCmsBundle(env.DB);
          cmsSpecials = bundle.specials
            .filter((s) => typeof s.slug === "string" && s.slug && s.active !== false)
            .map((s) => ({ slug: String(s.slug), updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : undefined }));
        } catch {
          cmsSpecials = [];
        }
      }
      const body = path === "/sitemap.xml" ? publicSitemapXml(articles, cmsSpecials) : newsSitemap(articles);
      return new Response(body, {
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=900" },
      });
    } catch {
      const body = path === "/sitemap.xml" ? publicSitemapXml([]) : newsSitemap([]);
      return new Response(body, {
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" },
      });
    }
  }
  if (path === "/api/media" || path.startsWith("/api/media/") || path.startsWith("/images/uploads/")) {
    const media = await handleMediaApi(path, request, staffUser(request, authEnv), env.DB);
    if (media) return media;
  }
  if (path === "/api/syndication/news.json" || path === "/api/syndication/news.xml") {
    const syn = await handleSyndicationApi(path, request, env.DB);
    if (syn) return syn;
  }
  if (path === "/api/cms/v2" || path.startsWith("/api/cms/v2/")) {
    const cms = await handleCmsV2Api(path, request, staffUser(request, authEnv), env.DB);
    if (cms) return cms;
  }
  if (path === "/api/operations" || path.startsWith("/api/operations/")) {
    const ops = await handleOperationsApi(
      path,
      request,
      staffUser(request, authEnv),
      env.DB,
      env as unknown as Record<string, unknown>,
    );
    if (ops) return ops;
  }
  // Store: public reads 404 without staff while /store is staff preview only.
  if (path === "/api/store" || path.startsWith("/api/store/")) {
    const { sessionClient } = await import("../client-session");
    const { loadWorkspace } = await import("../workspace-row");
    const { sendMail, mailConfigured, notifyStaff } = await import("../mailer");
    const { postQuotesSlack, slackQuotesConfigured } = await import("../slack");
    const { money } = await import("../../src/lib/workspace");
    let client = null;
    try {
      const ws = await loadWorkspace(env.DB);
      client = await sessionClient(env.DB, request, ws);
    } catch {
      client = null;
    }
    const store = await handleStoreApi(path, request, {
      db: env.DB,
      staff: staffUser(request, authEnv),
      client,
      limit: (key, limit, windowSeconds) => hit(env.DB, key, limit, windowSeconds),
      clientKey: clientIp(request),
      onOrderCreated: async ({ order, invoice, eft }) => {
        const ref = String(order.reference || "");
        const invNum = String(invoice?.number || `INV-${ref}`);
        const total = money(Number(order.total_cents || 0));
        // Items the team checks first have no invoice yet: say so, and don't ask for money.
        const waiting = !invoice;
        const eftLines =
          eft && eft.accountNumber
            ? [
                "",
                "EFT Banking Details:",
                `Bank: ${String(eft.bankName || "")}`,
                `Account Name: ${String(eft.accountName || "")}`,
                `Account Number: ${String(eft.accountNumber || "")}`,
                `Branch Code: ${String(eft.branchCode || "")}`,
                `Reference: ${invNum}`,
              ]
            : ["", `Reference: ${invNum}`, "We’ll send our banking details separately. Please don’t pay until you have them."];
        if (order.client_email && mailConfigured()) {
          await sendMail({
            to: String(order.client_email),
            subject: waiting ? `We have your Custom Nation order ${ref}` : `Custom Nation Order Confirmed — EFT Invoice ${invNum}`,
            text: [
              `Hi ${String(order.client_name || "there")},`,
              "",
              `Thank you for your Custom Nation order (${ref}): ${String(order.title)}.`,
              ...(waiting
                ? [`Order total: ${total}`, "", "We check this order first, then email your EFT invoice. Please don’t pay anything yet."]
                : [`Invoice total: ${total}`, ...(invoice?.due_date ? [`Please pay by: ${String(invoice.due_date)}`] : []), ...eftLines]),
              "",
              "View your order and track your order anytime at https://customnation.co.za/account",
              "Custom Nation · sales@customnation.co.za",
            ].join("\n"),
          }).catch(() => null);
        }
        await notifyStaff(`New Store Order ${ref} (${total})`, [
          `Client: ${String(order.client_name)} <${String(order.client_email)}>`,
          `Order: ${String(order.title)}`,
          waiting ? `No invoice yet · Total: ${total}` : `Invoice: ${invNum} · Total: ${total}`,
          waiting
            ? "Check the order in Operations → Orders, then press Issue EFT invoice."
            : "Open Operations → Orders to mark paid and start the journey.",
          ...(waiting || eft ? [] : ["No bank details are saved, so the client was told to wait for them. Add them in Operations → Settings."]),
        ]).catch(() => null);
        if (slackQuotesConfigured()) {
          await postQuotesSlack(`New Store Order ${ref} (${total})`, [
            `${String(order.client_name)} (${String(order.client_email)}) · ${String(order.title)}`,
            waiting ? "Waiting for your check before an invoice is issued." : `Invoice ${invNum} raised.`,
          ]).catch(() => null);
        }
      },
    });
    if (store) return store;
  }
  // QuickBooks Online removed — never start OAuth; redirect Ops or return gone.
  if (path === "/auth/quickbooks" || path === "/auth/quickbooks/callback") {
    return Response.redirect("https://customnation.co.za/operations", 302);
  }
  if (path === "/auth/quickbooks/disconnect") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    return json(410, { error: "QuickBooks Online has been removed from Custom Nation." });
  }
  if (COMING_SOON_ONLY && !PREVIEW_SITE &&
      (path === "/api/public/content" || path === "/_serverFn" || path.startsWith("/_serverFn/")) &&
      !staffUser(request, authEnv)) {
    return json(503, { error: "The full website is not available yet." });
  }
  try {
    if (path === "/api/public/content") {
      if (request.method !== "GET")
        return json(405, { error: "Method not allowed." });
      const previewDrafts =
        new URL(request.url).searchParams.get("preview") === "1" &&
        Boolean(staffUser(request, authEnv));
      return json(200, await publicPublishedContent({ previewDrafts }));
    }
    if (path === "/api/content") {
      const user = staffUser(request, authEnv);
      if (!user) return json(401, { error: "Staff sign-in required." });
      if (request.method === "GET")
        return json(200, {
          records: await readWorkspace(env.DB, editorialSeeds()),
          user,
        });
      if (request.method !== "POST")
        return json(405, { error: "Method not allowed." });
      return json(
        200,
        await mutateContent(
          env.DB,
          editorialSeeds(),
          await boundedJson(request),
          user.email,
        ),
      );
    }
    if (path === "/api/workspace") {
      if (request.method === "POST") {
        const body = (await boundedJson(request)) as Record<string, unknown>;
        // Client portal Accept quote — require portal session inside handleQuoteApi; guests fail closed.
        if (String(body.action || "") === "accept-quote") {
          return handleQuoteApi(
            env.DB,
            new Request(request.url, {
              method: "POST",
              headers: request.headers,
              body: JSON.stringify({
                ...body,
                action: "accept-quote",
                quoteId: body.quoteId || body.id,
              }),
            }),
            staffUser(request, authEnv),
          );
        }
        const user = staffUser(request, authEnv);
        if (!user) return json(401, { error: "Staff sign-in required." });
        try {
          return json(200, await mutateWorkspace(env.DB, user, body));
        } catch (error) {
          if (error instanceof WorkspaceConflictError) return json(409, { error: error.message });
          return json(400, {
            error: error instanceof Error ? error.message : "Please try again.",
          });
        }
      }
      const user = staffUser(request, authEnv);
      if (!user) return json(401, { error: "Staff sign-in required." });
      if (request.method === "GET") return json(200, await readStaffWorkspace(env.DB, user));
      return json(405, { error: "Method not allowed." });
    }
    if (path === "/api/quote") {
      return handleQuoteApi(env.DB, request, staffUser(request, authEnv));
    }
    if (path === "/api/usa/prices") {
      return handleUsaPricesApi(request, env.DB);
    }
    if (path === "/api/usa/search") {
      return handleUsaSearchApi(request, env.DB, env);
    }
    if (path === "/api/usa/setup") {
      return handleUsaSetupApi(request, env.DB, env);
    }
    if (path === "/api/go-custom/prices") {
      return handleGoCustomPricesApi(request, env.DB);
    }
    if (path === "/api/prices") {
      return handlePricesApi(env.DB, request, staffUser(request, authEnv));
    }
    {
      const landed = await handleLandedCostApi(path, request, staffUser(request, authEnv), env.DB);
      if (landed) return landed;
    }
    {
      const newsletter = await handleNewsletterApi(request, env.DB, env as unknown as Record<string, unknown>);
      if (newsletter) return newsletter;
    }
  } catch (error) {
    if (error instanceof CmsError)
      return json(error.status, { error: error.message });
    console.error(
      "[cms] Editorial storage or publication validation unavailable.",
    );
    return json(503, {
      error: "Website content is temporarily unavailable. Please try again.",
    });
  }
  if (path.startsWith("/api/"))
    return json(503, {
      error: "This account or integration service is not connected.",
    });
  if (request.method === "GET" && anonymousPublicDocument(request, path)) {
    const cache = edgeCache();
    const hit = cache ? await cache.match(documentCacheKey(request)) : undefined;
    if (hit) {
      // Browsers keep it two minutes, whatever TTL the cached copy picked up.
      const fresh = new Response(hit.body, hit);
      fresh.headers.set("cache-control", "public, max-age=120");
      return fresh;
    }
  }
  const result = await next();
  if (result instanceof Response) {
    const storeStaff = isStaffPreviewOnlyPath(path) && Boolean(staffUser(request, authEnv));
    if (PREVIEW_SITE || storeStaff || (COMING_SOON_ONLY && (result.status === 307 || result.status === 302))) {
      result.headers.set("x-robots-tag", "noindex, nofollow");
    }
    if (request.method === "GET" || request.method === "HEAD") {
      if (path.startsWith("/images/_resp/") || path.startsWith("/fonts/")) {
        result.headers.set("cache-control", "public, max-age=31536000, immutable");
      } else if (path.startsWith("/images/")) {
        result.headers.set("cache-control", "public, max-age=86400");
      } else if (
        // The store is staff-only while it is built: never cached by a browser, proxy or this edge.
        storeStaff ||
        path.startsWith("/operations") ||
        path.startsWith("/account") ||
        path.startsWith("/auth/") ||
        path.startsWith("/api/")
      ) {
        result.headers.set("cache-control", "private, no-store");
      } else if (anonymousPublicDocument(request, path) && result.status === 200) {
        // Same Coming Soon page for every logged-out visitor. Let the browser
        // and this data centre reuse it. Staff cookies never match this branch.
        result.headers.set("cache-control", "public, max-age=120");
        const cache = edgeCache();
        const type = result.headers.get("content-type") || "";
        // GET only: a HEAD response has no body, and caching it served blank pages to everyone (25 Nov 2026).
        if (request.method === "GET" && cache && type.includes("text/html") && !result.headers.has("set-cookie")) {
          const copy = result.clone();
          const key = documentCacheKey(request);
          const stored = copy.arrayBuffer().then((body) =>
            // Never store an empty page.
            body.byteLength > 0 ? cache.put(key, new Response(body, { status: copy.status, headers: copy.headers })) : undefined,
          );
          const waitUntil = (cloudflareWorkers as { waitUntil?: (promise: Promise<unknown>) => void }).waitUntil;
          if (typeof waitUntil === "function") waitUntil(stored);
          else await stored;
        }
      }
    }
  }
  return result;
}

/** Logged-out shoppers all receive the same public HTML. Signed-in pages stay private. */
function anonymousPublicDocument(request: Request, path: string) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (privateDocument(path) || isStaffPreviewOnlyPath(path)) return false;
  if (
    path.startsWith("/api/") ||
    path.startsWith("/auth/") ||
    path.startsWith("/_") ||
    path.startsWith("/operations") ||
    path.startsWith("/account") ||
    path === "/robots.txt" ||
    path === "/sitemap.xml" ||
    path === "/news-sitemap.xml"
  ) {
    return false;
  }
  if (/\.(?:css|js|mjs|map|png|jpe?g|webp|gif|avif|svg|ico|woff2?|ttf|json|xml|txt|webmanifest|mp4)$/i.test(path)) {
    return false;
  }
  const cookie = request.headers.get("cookie") || "";
  if (cookie.includes("cn_staff_session=") || cookie.includes("cn_session=")) return false;
  return true;
}

/** Cached HTML is per build: after a deploy the old pages (and their old CSS/JS links) are never served. */
const BUILD_ID = typeof __CN_BUILD_ID__ === "string" ? __CN_BUILD_ID__ : "dev";

function documentCacheKey(request: Request) {
  const url = new URL(request.url);
  url.hash = "";
  url.searchParams.set("__cn_build", BUILD_ID);
  return new Request(url.toString(), { method: "GET" });
}

function edgeCache() {
  try {
    return "caches" in globalThis ? (caches as unknown as { default: Cache }).default : null;
  } catch {
    return null;
  }
}

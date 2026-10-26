import { COMING_SOON_ONLY, PREVIEW_SITE } from "../../src/lib/coming-soon-gate";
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
import { handleCrmApi } from "../crm-api";
import { handleMatrixApi } from "../matrix-api";
import { handleUsaPricesApi } from "../usa-prices-api";
import { handleUsaSearchApi, handleUsaSetupApi } from "../usa-search-api";
import { handleGoCustomPricesApi } from "../go-custom-api";
import { handleNewsletterApi } from "../newsletter-api";
import { handleClientPortalApi } from "../client-portal-api";
import { handleLandedCostApi } from "../landed-cost-api";
import { handleMediaApi } from "../media-api";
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
export default async function customNationAccess(
  event: { req: Request },
  next: () => unknown,
) {
  try {
    return await handleRequest(event, next);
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

async function handleRequest(event: { req: Request }, next: () => unknown) {
  const request = event.req;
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
      const body = path === "/sitemap.xml" ? publicSitemapXml(articles) : newsSitemap(articles);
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
  if (path === "/api/media" || path.startsWith("/images/uploads/")) {
    const media = await handleMediaApi(path, request, staffUser(request, authEnv), env.DB);
    if (media) return media;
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
      return json(200, await publicPublishedContent());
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
      return handleUsaPricesApi(request);
    }
    if (path === "/api/usa/search") {
      return handleUsaSearchApi(request, env.DB, env);
    }
    if (path === "/api/usa/setup") {
      return handleUsaSetupApi(request, env.DB, env);
    }
    if (path === "/api/go-custom/prices") {
      return handleGoCustomPricesApi(request);
    }
    {
      const landed = await handleLandedCostApi(path, request, staffUser(request, authEnv), env.DB);
      if (landed) return landed;
    }
    {
      const newsletter = await handleNewsletterApi(request, env.DB);
      if (newsletter) return newsletter;
    }
    {
      const crm = await handleCrmApi(path, request, staffUser(request, authEnv));
      if (crm) return crm;
    }
    {
      const matrix = await handleMatrixApi(path, request, staffUser(request, authEnv));
      if (matrix) return matrix;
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
    if (PREVIEW_SITE || (COMING_SOON_ONLY && (result.status === 307 || result.status === 302))) {
      result.headers.set("x-robots-tag", "noindex, nofollow");
    }
    if (request.method === "GET" || request.method === "HEAD") {
      if (path.startsWith("/images/_resp/") || path.startsWith("/fonts/")) {
        result.headers.set("cache-control", "public, max-age=31536000, immutable");
      } else if (path.startsWith("/images/")) {
        result.headers.set("cache-control", "public, max-age=86400");
      } else if (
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
        if (cache && type.includes("text/html") && !result.headers.has("set-cookie")) {
          const stored = cache.put(documentCacheKey(request), result.clone());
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

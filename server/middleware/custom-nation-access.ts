import { COMING_SOON_ONLY } from "../../src/lib/coming-soon-gate";
import { env } from "cloudflare:workers";
import { accessResponse, staffUser } from "../../scripts/staff-access.mjs";
import {
  boundedJson,
  discardRequestBody,
  CmsError,
  mutateContent,
  readWorkspace,
} from "../../scripts/cms-store.ts";
import { editorialSeeds, publishedContent } from "../editorial";
import { staffEnvironment } from "../staff-env";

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

async function handleRequest(event: { req: Request }, next: () => unknown) {
  const request = event.req;
  const authEnv = staffEnvironment();
  const response = await accessResponse(request, { env: authEnv });
  if (response) return response;
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") ||
    "/";
  // Keep both public transports behind the owner's launch gate; staff can review publication.
  if (COMING_SOON_ONLY &&
      (path === "/api/public/content" || path === "/_serverFn" || path.startsWith("/_serverFn/")) &&
      !staffUser(request, authEnv)) {
    return json(503, { error: "The full website is not available yet." });
  }
  try {
    if (path === "/api/public/content") {
      if (request.method !== "GET")
        return json(405, { error: "Method not allowed." });
      return json(200, await publishedContent(env.DB));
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
  } catch (error) {
    if (error instanceof CmsError)
      return json(error.status, { error: error.message });
    // Never fall back after a DB failure: doing so could resurrect unpublished copy.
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
  const result = await next();
  if (
    result instanceof Response &&
    (path.startsWith("/operations") || request.method === "GET")
  ) {
    result.headers.set("cache-control", "private, no-store");
  }
  return result;
}

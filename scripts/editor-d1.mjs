// Vite serves the legacy JSON plugin. Exercise the Worker CMS v2 handlers
// against an isolated SQLite D1 binding, using the real staff session cookie.
import "./node-test-hooks.mjs";
import { sqliteD1 } from "./d1-sqlite.mjs";
import { staffUser } from "./staff-access.mjs";
import { env } from "./cloudflare-workers-stub.mjs";

export async function bindEditor(context, origin, secret) {
  const { ensureRelationalSchema } = await import("../server/db-bootstrap.ts");
  const { handleCmsV2Api } = await import("../server/cms-v2.ts");
  const { publicPublishedContent } = await import("../server/public-content.ts");
  const db = sqliteD1();
  await ensureRelationalSchema(db);
  env.DB = db;
  const auth = {
    AUTH_SECRET: secret,
    CUSTOM_NATION_ADMIN_EMAILS: "editor@example.test",
    CUSTOM_NATION_PUBLIC_ORIGIN: origin,
  };
  await context.route(origin + "/api/cms/v2/**", async route => {
    const req = route.request();
    const request = new Request(req.url(), {
      method: req.method(),
      headers: await req.allHeaders(),
      body: req.postDataBuffer() ?? undefined,
    });
    const response = await handleCmsV2Api(new URL(req.url()).pathname, request, staffUser(request, auth), db);
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await context.route(origin + "/api/public/content*", async route => {
    await route.fulfill({ json: await publicPublishedContent() });
  });
  const savedDraft = slug => JSON.parse(db.raw.prepare(
    "SELECT draft_json FROM cms_documents WHERE kind='hotspot-banner' AND slug=?"
  ).get(slug).draft_json);
  return { publicState: publicPublishedContent, savedDraft };
}

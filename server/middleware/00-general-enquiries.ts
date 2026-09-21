import { staffUser } from '../../scripts/staff-access.mjs';
import { staffEnvironment } from '../staff-env';
import { COMING_SOON_ONLY } from '../../src/lib/coming-soon-gate';
import { discardRequestBody } from '../../scripts/cms-store.ts';
import { enquiriesResponse } from '../../scripts/general-enquiries.mjs';

export default async function generalEnquiries(
  event: { req: Request & { runtime?: { cloudflare?: { env?: Record<string, unknown> } } } },
  next: () => unknown,
) {
  let path = new URL(event.req.url).pathname;
  try { path = decodeURIComponent(path).replace(/\/+$/, '') || '/'; } catch { /* Main access middleware rejects malformed paths. */ }
  if (COMING_SOON_ONLY && (path === '/enquiries' || path === '/api/enquiries') && !staffUser(event.req, staffEnvironment())) {
    await discardRequestBody(event.req);
    return path === '/enquiries'
      ? new Response(null, { status: 303, headers: { location: '/', 'cache-control': 'private, no-store' } })
      : Response.json({ error: 'Online enquiries are not available yet. Please email info@customnation.co.za.' }, { status: 503, headers: { 'cache-control': 'private, no-store' } });
  }
  const response = await enquiriesResponse(event.req, event.req.runtime?.cloudflare?.env ?? process.env);
  if (response) {
    // Match the CMS boundary: finish rejected bodies before returning through Wrangler.
    await discardRequestBody(event.req);
    return response;
  }
  return next();
}

import { staffUser } from '../../scripts/staff-access.mjs';
import { staffEnvironment } from '../staff-env';
import { COMING_SOON_ONLY } from '../../src/lib/coming-soon-gate';
import { discardRequestBody } from '../../scripts/cms-store.ts';
import { enquiriesResponse } from '../../scripts/general-enquiries.mjs';
import { notifyStaff } from '../mailer';
import { postQuotesSlack } from '../slack';

export default async function generalEnquiries(
  event: { req: Request & { runtime?: { cloudflare?: { env?: Record<string, unknown> } } } },
  next: () => unknown,
) {
  let path = new URL(event.req.url).pathname;
  try { path = decodeURIComponent(path).replace(/\/+$/, '') || '/'; } catch { /* Main access middleware rejects malformed paths. */ }
  // The standalone /enquiries page stays hidden while Coming Soon is on; the API stays open so the
  // partnership form on the Coming Soon homepage works.
  if (COMING_SOON_ONLY && path === '/enquiries' && !staffUser(event.req, staffEnvironment())) {
    await discardRequestBody(event.req);
    return new Response(null, { status: 303, headers: { location: '/', 'cache-control': 'private, no-store' } });
  }
  const isSubmit = path === '/api/enquiries' && event.req.method === 'POST';
  const copy = isSubmit ? event.req.clone() : null;
  const response = await enquiriesResponse(event.req, event.req.runtime?.cloudflare?.env ?? process.env);
  if (response) {
    // Match the CMS boundary: finish rejected bodies before returning through Wrangler.
    await discardRequestBody(event.req);
    if (copy && response.status === 201) await afterNewEnquiry(copy);
    return response;
  }
  return next();
}

/** Automation for a new enquiry: a staff email and a Slack #cn-quotes alert. Best effort. */
async function afterNewEnquiry(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return;
  }
  const text = (key: string, max: number) => String(body[key] ?? '').trim().slice(0, max);
  const enquiry = { name: text('name', 120), email: text('email', 254).toLowerCase(), phone: text('phone', 32), subject: text('subject', 160), message: text('message', 3000) };
  await notifyStaff(`New enquiry: ${enquiry.subject || enquiry.name}`, [
    `From: ${enquiry.name} <${enquiry.email}>${enquiry.phone ? `, ${enquiry.phone}` : ''}`,
    `Subject: ${enquiry.subject}`,
    '',
    enquiry.message,
    '',
    'The enquiry is in the Operations inbox.',
  ]);
  await postQuotesSlack(`New enquiry: ${enquiry.subject || enquiry.name}`, [
    `From: ${enquiry.name} · ${enquiry.email}${enquiry.phone ? ` · ${enquiry.phone}` : ''}`,
    enquiry.message.slice(0, 800),
  ]);
}


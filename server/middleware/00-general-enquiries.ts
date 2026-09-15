import { enquiriesResponse } from '../../scripts/general-enquiries.mjs';

export default async function generalEnquiries(
  event: { req: Request & { runtime?: { cloudflare?: { env?: Record<string, unknown> } } } },
  next: () => unknown,
) {
  const response = await enquiriesResponse(event.req, event.req.runtime?.cloudflare?.env ?? process.env);
  return response ?? next();
}

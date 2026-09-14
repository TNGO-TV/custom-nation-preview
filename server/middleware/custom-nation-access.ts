import { accessResponse } from '../../scripts/staff-access.mjs';

export default async function customNationAccess(event: { req: Request }, next: () => unknown) {
  const response = await accessResponse(event.req);
  if (response) return response;
  // The imported CMS is a development filesystem editor. Never claim it saved in a serverless build.
  if (new URL(event.req.url).pathname.startsWith('/api/')) {
    return Response.json({ error: 'The production data service is not connected. Use the secured content preview.' }, { status: 503 });
  }
  return next();
}

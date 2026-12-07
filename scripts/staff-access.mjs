import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SESSION = 'cn_staff_session';
const FLOW = 'cn_staff_oauth';
const AGE = 8 * 60 * 60;
const json = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } });
const safeEqual = (a, b) => typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function config(env = process.env) {
  const origin = env.CUSTOM_NATION_PUBLIC_ORIGIN || (env.NODE_ENV === 'production' ? '' : 'http://localhost:8080');
  try {
    const url = new URL(origin);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return null;
    return { origin: url.origin, secret: env.AUTH_SECRET, secure: url.protocol === 'https:', emails: String(env.CUSTOM_NATION_ADMIN_EMAILS || '').toLowerCase().split(/[,;\s]+/).filter(Boolean) };
  } catch { return null; }
}

export function seal(value, purpose, secret) {
  const body = Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(`${purpose}:${body}`).digest('base64url')}`;
}

function unseal(token, purpose, secret) {
  if (!token || token.length > 4096) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra) return null;
  const expected = createHmac('sha256', secret).update(`${purpose}:${body}`).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(body, 'base64url').toString());
    return Number.isSafeInteger(value.exp) && value.exp > Math.floor(Date.now() / 1000) ? value : null;
  } catch { return null; }
}

function cookie(request, name) {
  return (request.headers.get('cookie') || '').split(';').map(v => v.trim()).find(v => v.startsWith(`${name}=`))?.slice(name.length + 1) || '';
}
function setCookie(name, value, age, cfg) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${cfg.secure ? '; Secure' : ''}`;
}
function redirect(location, cookies = []) {
  const headers = new Headers({ location, 'cache-control': 'private, no-store' });
  for (const value of cookies) headers.append('set-cookie', value);
  return new Response(null, { status: 303, headers });
}

export function staffUser(request, env = process.env) {
  const cfg = config(env);
  if (!cfg) return null;
  const user = unseal(cookie(request, SESSION), 'staff', cfg.secret);
  if (!user || typeof user.sub !== 'string' || !user.sub || typeof user.email !== 'string' || !cfg.emails.includes(user.email)) return null;
  return { name: String(user.name || user.email), email: user.email, staff: true };
}

export function privateSourcePath(path) {
  let decoded;
  try { decoded = decodeURIComponent(path).replaceAll('\\', '/'); } catch { return true; }
  return /(?:^|\/)(?:\.local-data|\.git|\.env[^/]*|\.dev\.vars|data)(?:\/|$)/i.test(decoded)
    || /(?:cms-ledger|workspace-ledger|qbo-tokens|build-options)\.json/i.test(decoded);
}

/** One boundary used by both Vite preview and the production server. */
export async function accessResponse(request, { env = process.env, fetchImpl = fetch } = {}) {
  const url = new URL(request.url);
  let path;
  try { path = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/'; }
  catch { return json(400, { error: 'Invalid request path.' }); }
  if (privateSourcePath(path)) return json(404, { error: 'Not found.' });
  const cfg = config(env);
  const user = staffUser(request, env);
  if (path === '/auth/staff') {
    const configured = cfg && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && cfg.emails.length;
    const body = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Staff access | Custom Nation</title><style>body{margin:0;background:#f9f8f5;color:#1a201d;font:18px/1.6 system-ui}main{max-width:580px;margin:12vh auto;padding:28px}h1{font-size:42px;line-height:1.1}a,button{display:inline-block;background:#ad322c;color:white;padding:12px 22px;border:0;text-decoration:none;font:inherit}.brand{letter-spacing:.15em;font-size:13px}p{margin:24px 0}</style><main><div class="brand">CUSTOM NATION / STAFF</div><h1>Your website workspace.</h1>${configured ? '<p>Sign in with your authorised Google account to manage website content.</p><a href="/auth/google">Continue with Google</a>' : '<p>Staff sign-in is not available right now. Please contact the site administrator.</p><a href="/">Back to Custom Nation</a>'}</main></html>`;
    return new Response(body, { status: configured ? 200 : 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' } });
  }
  if (path === '/auth/google' || path === '/auth/google/callback' || path === '/auth/sign-in' || path === '/auth/callback') {
    if (request.method !== 'GET') return json(405, { error: 'Method not allowed.' });
    if (!cfg || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !cfg.emails.length) return json(503, { error: 'Staff sign-in has not been configured.' });
    if (url.origin !== cfg.origin) return redirect(`${cfg.origin}/auth/staff`);
    // Preserve the existing Worker's registered Google redirect when configured.
    const callbackPath = env.CUSTOM_NATION_GOOGLE_CALLBACK_PATH || '/auth/google/callback';
    if (!['/auth/google/callback', '/auth/callback'].includes(callbackPath)) return json(503, { error: 'Staff sign-in has not been configured.' });
    const callback = `${cfg.origin}${callbackPath}`;
    if (path === '/auth/google' || path === '/auth/sign-in') {
      const nonce = randomBytes(32).toString('base64url');
      const verifier = randomBytes(48).toString('base64url');
      const { createHash } = await import('node:crypto');
      const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authorize.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: callback, response_type: 'code', scope: 'openid email profile', state: nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account' }).toString();
      return redirect(authorize.href, [setCookie(FLOW, seal({ nonce, verifier, exp: Math.floor(Date.now() / 1000) + 600 }, 'oauth', cfg.secret), 600, cfg)]);
    }
    const clear = setCookie(FLOW, '', 0, cfg);
    const flow = unseal(cookie(request, FLOW), 'oauth', cfg.secret);
    let response;
    if (!flow || !safeEqual(flow.nonce, url.searchParams.get('state')) || !url.searchParams.get('code')) {
      response = json(400, { error: 'Sign-in expired or could not be verified. Please start again.' });
    } else {
      try {
        const tokenResponse = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: callback, grant_type: 'authorization_code', code: url.searchParams.get('code'), code_verifier: flow.verifier }), signal: AbortSignal.timeout(15000) });
        const token = await tokenResponse.json();
        if (!tokenResponse.ok || typeof token.access_token !== 'string') throw new Error('Token exchange failed');
        const identityResponse = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15000) });
        const identity = await identityResponse.json();
        const email = typeof identity.email === 'string' ? identity.email.toLowerCase() : '';
        if (!identityResponse.ok || identity.email_verified !== true || typeof identity.sub !== 'string' || !identity.sub || !cfg.emails.includes(email)) {
          response = json(403, { error: 'This Google account is not authorised for staff access.' });
        } else {
          const session = seal({ sub: identity.sub, email, name: String(identity.name || email).slice(0, 120), exp: Math.floor(Date.now() / 1000) + AGE }, 'staff', cfg.secret);
          response = redirect('/operations', [setCookie(SESSION, session, AGE, cfg)]);
        }
      } catch { response = json(502, { error: 'Google sign-in could not finish. Please try again.' }); }
    }
    response.headers.append('set-cookie', clear);
    return response;
  }
  if (path === '/auth/staff/sign-out') {
    if (request.method !== 'POST') return json(405, { error: 'Use the sign-out button.' });
    if (!cfg || request.headers.get('origin') !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
    return redirect('/auth/staff', [setCookie(SESSION, '', 0, cfg)]);
  }
  if (path === '/api/staff/session') return user ? json(200, { user }) : json(401, { error: 'Staff sign-in required.' });
  if (path === '/operations' || path.startsWith('/operations/')) return user ? null : redirect('/auth/staff');
  // Only the explicit published projection is anonymous. No generic /api/public bypass.
  if (path === '/api/public/content' && request.method === 'GET') return null;
  // Curated /usa sales prices from D1 (Operations → Prices). Sales price only; empty list when none are set.
  if (path === '/api/usa/prices' && request.method === 'GET') return null;
  // SA–USA live search: RIG public search plus our own catalogue; one rand figure at most, rate limited in the handler.
  if (path === '/api/usa/search' && request.method === 'GET') return null;
  if (path === '/api/usa/setup' && request.method === 'GET') return null;
  // Go Custom cards: one "From" total per card for shoppers (no price build-up).
  if (path === '/api/go-custom/prices' && request.method === 'GET') return null;
  // One indicative landed-cost total for the public calculator. The rate card itself stays staff-only (/api/usa/rates).
  if (path === '/api/usa/estimate' && request.method === 'GET') return null;
  // Store reads (active products only). The handler answers 404 without staff while /store is staff preview only.
  if ((path === '/api/store/products' || /^\/api\/store\/products\/[^/]+$/.test(path)) && ['GET', 'HEAD'].includes(request.method)) return null;
  // Store cart & checkout: handleStoreApi answers 404 while hidden and requires client sign-in on checkout.
  if (path === '/api/store/cart' || path === '/api/store/checkout') {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return null;
    if (['POST', 'DELETE'].includes(request.method)) {
      const origin = request.headers.get('origin');
      if (origin && cfg && origin !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
      return null;
    }
  }
  // Published news articles only (Operations → News). Drafts never leave D1.
  if (path === '/api/news' && ['GET', 'HEAD'].includes(request.method)) return null;
  // Public rifle builder needs catalogue + new quote submit on the Worker.
  // Staff-only quote actions stay enforced inside handleQuoteApi.
  if (path === '/api/quote') {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return null;
    if (request.method === 'POST') {
      const origin = request.headers.get('origin');
      if (origin && cfg && origin !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
      return null;
    }
  }
  // Portal Accept quote posts here; custom-nation-access routes accept-quote to handleQuoteApi.
  // Other workspace actions stay staff-gated inside that middleware after this pass-through.
  if (path === '/api/workspace' && request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && cfg && origin !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
    return null;
  }
  // Client registration and email-code sign-in. Quote create still requires a verified cn_session.
  if ((path === '/api/auth/me' || path === '/api/auth/config') && request.method === 'GET') return null;
  // Client portal: every route is scoped to the cn_session client inside client-portal-api.
  if ((path === '/api/client' || path.startsWith('/api/client/')) && request.method === 'GET') return null;
  if (request.method === 'POST' && (
    ['/api/auth/register', '/api/auth/code', '/api/auth/otp', '/api/auth/verify', '/api/auth/sign-out', '/api/auth/whatsapp/send', '/api/auth/whatsapp/verify', '/api/newsletter'].includes(path) ||
    path.startsWith('/api/client/')
  )) {
    const origin = request.headers.get('origin');
    if (origin && cfg && origin !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
    return null;
  }
  if (path.startsWith('/api/')) {
    // Remaining /api/* routes require authorised staff.
    if (!user) return json(401, { error: 'Staff sign-in required.' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.get('origin') !== cfg.origin) return json(403, { error: 'Request origin rejected.' });
  }
  return null;
}

export async function writeWebResponse(response, res) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => { if (key !== 'set-cookie') res.setHeader(key, value); });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader('set-cookie', cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}

export function staffAccessPlugin() {
  return { name: 'custom-nation-staff-access', configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      res.setHeader("X-Custom-Nation", "preview-repair");
      try {
        const request = new Request(new URL(req.url || '/', config()?.origin || 'http://localhost:8080'), { method: req.method, headers: new Headers(Object.entries(req.headers).flatMap(([k, v]) => Array.isArray(v) ? v.map(x => [k, x]) : v === undefined ? [] : [[k, v]])) });
        const response = await accessResponse(request);
        if (response) return writeWebResponse(response, res);
        req.customNationStaff = staffUser(request);
        next();
      } catch { await writeWebResponse(json(500, { error: 'Staff access unavailable.' }), res); }
    });
  } };
}

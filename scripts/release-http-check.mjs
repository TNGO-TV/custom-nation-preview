#!/usr/bin/env node
// Read-only deployment checks. Does not create sessions or submit customer data.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const [base, mode = 'coming-soon', output = '.local-data/release-evidence/http.json'] = process.argv.slice(2);
assert(base, 'Usage: node scripts/release-http-check.mjs BASE_URL [coming-soon|full] [OUTPUT]');
assert(['coming-soon', 'full'].includes(mode), 'Unknown release mode');
const origin = new URL(base).origin;
const checks = [];
async function check(path, expected, options = {}) {
  const response = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(20000), ...options });
  const body = await response.text();
  const result = { path, method: options.method || 'GET', status: response.status, expected,
    location: response.headers.get('location')?.split('?')[0] || null,
    cache: response.headers.get('cache-control'), ok: expected.includes(response.status) };
  checks.push(result);
  return { response, body, result };
}
try {
  const home = await check('/', [200]);
  if (mode === 'coming-soon') home.result.ok &&= /CUSTOM NATION/i.test(home.body) && /OUR BRANDS/i.test(home.body);
  for (const path of ['/privacy', '/auth/staff']) await check(path, [200]);
  const operations = await check('/operations', [302, 303, 307]);
  operations.result.ok &&= operations.result.location === '/auth/staff';
  for (const path of ['/api/content', '/api/staff/session', '/api/workspace', '/api/quote?catalogue=1', '/api/staff/enquiries']) {
    const value = await check(path, [401]);
    value.result.ok &&= /no-store/.test(value.result.cache || '');
  }
  const me = await check('/api/auth/me', [200]);
  me.result.ok &&= /no-store/.test(me.result.cache || '') && /"user"\s*:\s*null/.test(me.body);
  await check('/enquiries', mode === 'full' ? [200] : [303]);
  await check('/api/enquiries', [405]);
  await check('/api/public/content', mode === 'full' ? [200] : [503]);
  if (mode === 'coming-soon') {
    for (const path of ['/account', '/account/documents/local-fixture', '/customise', '/experience']) await check(path, [302, 303, 307]);
  }
  await check('/operations/enquiries', [302, 303, 307]);
  const forged = await check('/api/staff/session', [401], { headers: { cookie: 'cn_staff_session=forged.invalid' } });
  forged.result.ok &&= /no-store/.test(forged.result.cache || '');
  for (const path of ['/.env', '/.dev.vars', '/.git/config', '/.local-data/workspace-ledger.json', '/data/cms-seed.json', '/src/lib/qbo-tokens.json', '/%2elocal-data/cms-ledger.json']) await check(path, [404]);
  await check('/auth/staff/sign-out', [405]);
  const oauth = await check('/auth/google', [302, 303]);
  const redirect = new URL(oauth.response.headers.get('location'));
  oauth.result.ok &&= redirect.origin === 'https://accounts.google.com' &&
    redirect.searchParams.get('redirect_uri') === `${origin}/auth/callback` &&
    redirect.searchParams.get('code_challenge_method') === 'S256';
  oauth.result.ok &&= /HttpOnly/i.test(oauth.response.headers.get('set-cookie') || '') && /no-store/.test(oauth.result.cache || '');
  // Missing OAuth state cannot reach Google's token exchange.
  await check('/auth/callback', [400]);
  for (const path of ['/brands', '/brands/american-rifle-company', '/brands/hardy', '/brands/grayboe', '/brands/international-barrels', '/brands/voere', '/brands/hst-mechanik', '/brands/falcon-optics', '/brands/associated', '/about', '/contact', '/usa', '/news']) {
    const value = await check(path, mode === 'full' ? [200] : [302, 303, 307]);
    if (mode === 'coming-soon') value.result.ok &&= value.result.location === '/';
  }
} catch (error) {
  checks.push({ ok: false, error: String(error) });
}
const report = { checkedAt: new Date().toISOString(), origin, mode, ok: checks.every(c => c.ok), checks };
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, checks: checks.length, failures: checks.filter(c => !c.ok), output }, null, 2));
process.exitCode = report.ok ? 0 : 1;

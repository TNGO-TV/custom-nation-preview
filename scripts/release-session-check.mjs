#!/usr/bin/env node
// Synthetic signed sessions are restricted to loopback; never impersonate live staff.
import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { seal } from './staff-access.mjs';
const [base = 'http://127.0.0.1:18973', expectedContentStatus = '503', output = '.local-data/release-evidence/local-session.json'] = process.argv.slice(2);
const url = new URL(base);
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Synthetic identity tests are loopback-only');
assert(['200', '503'].includes(expectedContentStatus), 'Expected content status must be 200 or 503');
const secret = 'local-release-fixture-secret-at-least-32-characters';
const token = (patch = {}) => seal({ sub: 'release-fixture', email: 'release@example.invalid', name: 'Release Fixture', exp: Math.floor(Date.now() / 1000) + 300, ...patch }, 'staff', secret);
const checks = [];
async function check(name, path, expected, options = {}) {
  // Wrangler's local proxy can reset a reused Node socket after rejecting an unread body.
  const headers = { connection: 'close', ...(options.headers || { cookie: `cn_staff_session=${token()}` }) };
  const response = await fetch(new URL(path, url), { redirect: 'manual', ...options, headers });
  const body = await response.text();
  const item = { name, status: response.status, expected, ok: response.status === expected };
  checks.push(item);
  return { response, body, item };
}
try {
  const session = await check('Signed allowlisted session', '/api/staff/session', 200);
  session.item.ok &&= JSON.parse(session.body).user.email === 'release@example.invalid' && /no-store/.test(session.response.headers.get('cache-control') || '');
  await check('Operations accepts staff', '/operations', 200);
  await check('Actual production content service status', '/api/content', Number(expectedContentStatus));
  await check('Expired session rejected', '/api/staff/session', 401, { headers: { cookie: `cn_staff_session=${token({ exp: 1 })}` } });
  await check('Non-allowlisted signed session rejected', '/api/staff/session', 401, { headers: { cookie: `cn_staff_session=${token({ email: 'denied@example.invalid' })}` } });
  for (const origin of [null, 'https://other.example.invalid']) {
    await check(`Mutation origin rejected: ${origin}`, '/api/content', 403, { method: 'POST', headers: { cookie: `cn_staff_session=${token()}`, ...(origin ? { origin } : {}), 'content-type': 'application/json' }, body: '{}' });
  }
  await check('GET logout denied', '/auth/staff/sign-out', 405);
  await check('Cross-origin logout denied', '/auth/staff/sign-out', 403, { method: 'POST', headers: { origin: 'https://other.example.invalid', cookie: `cn_staff_session=${token()}` } });
  const logout = await check('Same-origin logout clears browser cookie', '/auth/staff/sign-out', 303, { method: 'POST', headers: { origin: url.origin, cookie: `cn_staff_session=${token()}` } });
  logout.item.ok &&= /cn_staff_session=;.*Max-Age=0/.test(logout.response.headers.get('set-cookie') || '');
  await check('No-cookie session after browser logout', '/api/staff/session', 401, { headers: {} });
} catch (error) { checks.push({ ok: false, error: String(error) }); }
await mkdir(dirname(output), { recursive: true });
const report = { checkedAt: new Date().toISOString(), origin: url.origin, synthetic: true, ok: checks.every(c => c.ok), checks };
await writeFile(output, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, checks: checks.length, failures: checks.filter(c => !c.ok), output }, null, 2));
process.exitCode = report.ok ? 0 : 1;

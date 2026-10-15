import test from 'node:test';
import assert from 'node:assert/strict';
import { accessResponse, staffUser, seal, privateSourcePath } from './staff-access.mjs';

const env = { AUTH_SECRET: 'test-secret-'.repeat(5), CUSTOM_NATION_PUBLIC_ORIGIN: 'https://preview.example', CUSTOM_NATION_ADMIN_EMAILS: 'editor@example.com', GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-google-secret' };
const token = (email = 'editor@example.com', exp = Math.floor(Date.now()/1000)+600) => seal({ sub:'google-test', email, name:'Editor', exp },'staff',env.AUTH_SECRET);
const req = (path, options={}) => new Request('https://preview.example'+path, options);
const signed = (path, options={}) => req(path,{...options,headers:{cookie:`cn_staff_session=${token()}`,...options.headers}});

test('malformed percent-encoded paths return a bounded client error', async () => {
  assert.equal((await accessResponse(req('/%ZZ'), { env })).status, 400);
});

test('the existing Cloudflare Google redirect and bookmarks remain supported', async () => {
  const existing = { ...env, CUSTOM_NATION_GOOGLE_CALLBACK_PATH: '/auth/callback' };
  const response = await accessResponse(req('/auth/sign-in'), { env: existing });
  assert.equal(new URL(response.headers.get('location')).searchParams.get('redirect_uri'), 'https://preview.example/auth/callback');
  const callback = await accessResponse(req('/auth/callback?code=fake&state=forged'), { env: existing });
  assert.equal(callback.status, 400);
  assert.equal((await accessResponse(req('/auth/google'), { env: { ...existing, CUSTOM_NATION_GOOGLE_CALLBACK_PATH: '//attacker.example' } })).status, 503);
});

test('staff session check is true only for a signed staff cookie', async () => {
  const anonymous = await accessResponse(req('/api/staff/session'), { env });
  assert.equal(anonymous.status, 401);
  const staff = await accessResponse(signed('/api/staff/session'), { env });
  assert.equal(staff.status, 200);
  const body = await staff.json();
  assert.equal(body.user.staff, true);
  const outsider = req('/api/staff/session', { headers: { cookie: `cn_staff_session=${token('outsider@example.com')}` } });
  assert.equal((await accessResponse(outsider, { env })).status, 401);
});

test('anonymous query parameters cannot grant staff or expose documents',async()=>{
  for(const path of ['/api/content','/api/workspace?view=staff','/api/workspace?staff=true','/api/workspace?document=test','/api/workspace?email=editor@example.com','/api/quickbooks/connect','/api/crm/partners','/api/crm/opportunities','/api/crm/activities','/api/crm/invoice-after-accept']) assert.equal((await accessResponse(req(path),{env})).status,401,path);
  const response=await accessResponse(req('/operations'),{env});assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/auth/staff');
});
test('crm health and crm records stay staff-only', async () => {
  assert.equal((await accessResponse(req('/api/crm/health'), { env })).status, 401);
  assert.equal(await accessResponse(signed('/api/crm/health'), { env }), null);
  for (const path of ['/api/crm/partners', '/api/crm/opportunities', '/api/crm/activities']) {
    assert.equal((await accessResponse(req(path), { env })).status, 401, path);
    assert.equal(await accessResponse(signed(path), { env }), null, path);
  }
  const invoice = { method: 'POST', headers: { origin: env.CUSTOM_NATION_PUBLIC_ORIGIN } };
  assert.equal((await accessResponse(req('/api/crm/invoice-after-accept', invoice), { env })).status, 401);
  assert.equal(await accessResponse(signed('/api/crm/invoice-after-accept', invoice), { env }), null);
  assert.equal((await accessResponse(signed('/api/crm/invoice-after-accept', { method: 'POST', headers: { origin: 'https://attacker.example' } }), { env })).status, 403);
});

test('anonymous rifle quote catalogue and submit pass the staff gate', async () => {
  assert.equal(await accessResponse(req('/api/usa/prices'), { env }), null);
  assert.equal((await accessResponse(req('/api/usa/prices', { method: 'POST' }), { env })).status, 401);
  assert.equal(await accessResponse(req('/api/go-custom/prices'), { env }), null);
  assert.equal((await accessResponse(req('/api/go-custom/prices', { method: 'POST' }), { env })).status, 401);
  assert.equal(await accessResponse(req('/api/quote?catalogue=1'), { env }), null);
  assert.equal(await accessResponse(req('/api/quote', { method: 'POST', headers: { origin: env.CUSTOM_NATION_PUBLIC_ORIGIN } }), { env }), null);
  assert.equal((await accessResponse(req('/api/quote', { method: 'POST', headers: { origin: 'https://attacker.example' } }), { env })).status, 403);
});

test('anonymous portal workspace accept-quote POST passes the staff gate', async () => {
  assert.equal(await accessResponse(req('/api/workspace', { method: 'POST', headers: { origin: env.CUSTOM_NATION_PUBLIC_ORIGIN } }), { env }), null);
  assert.equal(await accessResponse(req('/api/workspace', { method: 'POST' }), { env }), null);
  assert.equal((await accessResponse(req('/api/workspace', { method: 'POST', headers: { origin: 'https://attacker.example' } }), { env })).status, 403);
  // GET workspace remains staff-gated at this boundary.
  assert.equal((await accessResponse(req('/api/workspace'), { env })).status, 401);
});

test('staff session is signed, unexpired and checked against current allowlist',()=>{
  assert.equal(staffUser(signed('/'),env).email,'editor@example.com');
  for(const value of [token('outsider@example.com'),token('editor@example.com',1),token()+'x','é'.repeat(30)]) assert.equal(staffUser(req('/',{headers:{cookie:`cn_staff_session=${value}`}}),env),null);
  assert.equal(staffUser(signed('/'),{...env,CUSTOM_NATION_ADMIN_EMAILS:''}),null);
  assert.equal(staffUser(signed('/'),{}),null);
});
test('staff mutations require the configured same origin',async()=>{
  assert.equal(await accessResponse(signed('/api/content',{method:'POST',headers:{origin:env.CUSTOM_NATION_PUBLIC_ORIGIN}}),{env}),null);
  for(const origin of [undefined,'https://attacker.example']) assert.equal((await accessResponse(signed('/api/content',{method:'POST',headers:origin?{origin}:{}}),{env})).status,403);
});
test('private records cannot be fetched through source or filesystem URLs',async()=>{
  for(const path of ['/src/lib/workspace-ledger.json','/src/lib/cms-ledger.json?raw','/.local-data/qbo-tokens.json','/@fs/tmp/app/.local-data/workspace-ledger.json','/data/cms-seed.json','/%2Elocal-data/workspace-ledger.json']) assert.equal((await accessResponse(signed(path),{env})).status,404,path);
  assert.equal(privateSourcePath('/images/brands/falcon.png'),false);
});
test('missing Google configuration fails closed with a useful staff page',async()=>{
  assert.equal((await accessResponse(req('/auth/staff'),{env:{}})).status,503);
  assert.equal((await accessResponse(req('/auth/google'),{env:{}})).status,503);
  assert.equal(await accessResponse(req('/'),{env:{}}),null);
});
test('Google callback rejects missing or mismatched browser state before token exchange',async()=>{
  let calls=0;const fetchImpl=async()=>{calls++;throw Error('unexpected');};
  const response=await accessResponse(req('/auth/google/callback?code=test&state=forged'),{env,fetchImpl});
  assert.equal(response.status,400);assert.equal(calls,0);
});
test('Google verified allowlisted identity receives a secure session with PKCE',async()=>{
  const start=await accessResponse(req('/auth/google'),{env});
  const authorize=new URL(start.headers.get('location'));
  assert.equal(authorize.origin,'https://accounts.google.com');assert.equal(authorize.searchParams.get('code_challenge_method'),'S256');
  const flowCookie=start.headers.getSetCookie()[0].split(';')[0];
  let calls=0;
  const fetchImpl=async(url,options)=>{
    calls++;
    if(url.endsWith('/token')) {assert.ok(options.body.get('code_verifier'));return Response.json({access_token:'fake-test-token'});}
    return Response.json({sub:'google-test',email:'editor@example.com',email_verified:true,name:'Editor'});
  };
  const response=await accessResponse(req('/auth/google/callback?code=test&state='+authorize.searchParams.get('state'),{headers:{cookie:flowCookie}}),{env,fetchImpl});
  assert.equal(calls,2);assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/operations');
  const session=response.headers.getSetCookie().find(v=>v.startsWith('cn_staff_session='));
  assert.match(session,/HttpOnly/);assert.match(session,/Secure/);
  assert.equal(staffUser(req('/',{headers:{cookie:session.split(';')[0]}}),env).email,'editor@example.com');
});
test('sign out clears staff session and rejects cross-origin logout',async()=>{
  const result=await accessResponse(signed('/auth/staff/sign-out',{method:'POST',headers:{origin:env.CUSTOM_NATION_PUBLIC_ORIGIN}}),{env});
  assert.match(result.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await accessResponse(signed('/auth/staff/sign-out',{method:'POST'}),{env})).status,403);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { enquiriesResponse } from './general-enquiries.mjs';
import { seal } from './staff-access.mjs';

// Use the runtime bundled with the deployment CLI, not Nitro's older transitive runtime.
const require=createRequire(import.meta.url);
const {Miniflare,convertV4MiniflareOptions}=createRequire(require.resolve('wrangler/package.json'))('miniflare');

const auth={AUTH_SECRET:'enquiry-test-secret-'.repeat(4),CUSTOM_NATION_PUBLIC_ORIGIN:'https://enquiries.example',CUSTOM_NATION_ADMIN_EMAILS:'staff@example.com'};
const cookie='cn_staff_session='+seal({sub:'test-staff',email:'staff@example.com',exp:Math.floor(Date.now()/1000)+3600},'staff',auth.AUTH_SECRET);
const sample=(extra={})=>({id:randomUUID(),name:'Synthetic Person',email:'synthetic@example.com',phone:'+27 12 345 6789',subject:'Website feedback',message:'A general website question.',consent:true,website:'',...extra});
const request=(path,method='GET',body,headers={})=>new Request(auth.CUSTOM_NATION_PUBLIC_ORIGIN+path,{method,headers:{...(body===undefined?{}:{'content-type':'application/json',origin:auth.CUSTOM_NATION_PUBLIC_ORIGIN}),...headers},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
const staff=(path,method='GET',body,headers={})=>request(path,method,body,{cookie,...headers});

test('general enquiries persist in real local D1 and enforce privacy, concurrency and limits',async(t)=>{
  const dir=await mkdtemp(join(tmpdir(),'cn-enquiries-'));
  const options=convertV4MiniflareOptions({workers:[{name:'enquiries-test',modules:true,script:'export default {fetch(){return new Response("fixture")}}',compatibilityDate:'2026-09-14',d1Databases:{DB:'enquiries-test'}}],d1Persist:dir});
  options.resourcePersistencePath=dir;
  let mf=new Miniflare(options);
  let db;
  const handle=req=>enquiriesResponse(req,{...auth,DB:db});
  try {
    db=await mf.getD1Database('DB');
    const schema=await readFile(new URL('../migrations/enquiries/0001_general_enquiries.sql',import.meta.url),'utf8');
    for(const sql of schema.replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(sql).run();
    await t.test('public form is accessible; anonymous visitors cannot read the inbox',async()=>{
      const page=await handle(request('/enquiries'));assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
      for(const path of ['/api/staff/enquiries','/api/staff/enquiries?staff=true'])assert.equal((await handle(request(path))).status,401);
      assert.equal((await handle(request('/operations/enquiries'))).status,303);
      assert.equal((await handle(staff('/operations/enquiries'))).status,200);
      assert.equal((await handle(request('/api/enquiries'))).status,405);
      assert.equal(await handle(request('/unrelated')),null);
    });
    await t.test('bad input, cross-origin requests and honeypot submissions store nothing',async()=>{
      const invalid=[{consent:false},{email:'wrong'},{name:'x'},{message:'a'.repeat(3001)},{website:'bot-filled'},{id:'invalid'}];
      for(const values of invalid)assert.equal((await handle(request('/api/enquiries','POST',sample(values)))).status,400);
      assert.equal((await handle(request('/api/enquiries','POST',sample(),{origin:'https://elsewhere.example'}))).status,403);
      assert.equal((await handle(request('/api/enquiries','POST',sample(),{'content-type':'text/plain'}))).status,415);
      assert.equal((await handle(request('/api/enquiries','POST','[]'))).status,400);
      assert.equal((await handle(request('/api/enquiries','POST','{oops'))).status,400);
      const oversized=request('/api/enquiries','POST',JSON.stringify(sample({message:'x'.repeat(17000)})));
      assert.equal((await handle(oversized)).status,413);
      assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM cn_general_enquiries').first('n'),0);
    });
    const item=sample({message:'Literal text <img src=x onerror=alert(1)> and "quotes".'});
    await t.test('retrying an accepted submission creates one record and exposes no contact details',async()=>{
      const first=await handle(request('/api/enquiries','POST',item,{'cf-connecting-ip':'192.0.2.1'}));assert.equal(first.status,201);
      const ack=await first.json();assert.equal(ack.id,item.id);assert.equal(ack.email,undefined);
      const retry=await handle(request('/api/enquiries','POST',item,{'cf-connecting-ip':'192.0.2.1'}));assert.equal(retry.status,200);
      assert.equal((await handle(request('/api/enquiries','POST',{...item,message:'A different message.'}))).status,409);
      assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM cn_general_enquiries').first('n'),1);
    });
    await t.test('records survive a new Worker instance',async()=>{
      await mf.dispose();mf=new Miniflare(options);db=await mf.getD1Database('DB');
      const response=await handle(staff('/api/staff/enquiries'));assert.equal(response.status,200);
      const data=await response.json();assert.equal(data.items[0].message,item.message);assert.equal(data.items[0].fingerprint,undefined);assert.equal(data.items[0].revision,1);
    });
    await t.test('status updates use current staff identity and reject concurrent stale writes',async()=>{
      const change={id:item.id,revision:1,status:'in_progress',actor:'forged@example.com'};
      const responses=await Promise.all([handle(staff('/api/staff/enquiries','PATCH',change)),handle(staff('/api/staff/enquiries','PATCH',{...change,status:'closed'}))]);
      assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
      const events=await db.prepare('SELECT * FROM cn_general_enquiry_events').all();assert.equal(events.results.length,1);assert.equal(events.results[0].actor,'staff@example.com');assert.equal(events.results[0].revision,2);
      assert.equal((await handle(staff('/api/staff/enquiries','PATCH',{...change,revision:2},{origin:'https://elsewhere.example'}))).status,403);
      assert.equal((await handle(staff('/api/staff/enquiries','PATCH',{...change,status:'unknown'}))).status,400);
      assert.equal((await handle(staff('/api/staff/enquiries?status=unknown'))).status,400);
      assert.equal((await handle(staff('/api/staff/enquiries?before=bad'))).status,400);
    });
    await t.test('concurrent public submissions are rate-limited without storing raw IPs',async()=>{
      const responses=await Promise.all(Array.from({length:6},()=>handle(request('/api/enquiries','POST',sample(),{'cf-connecting-ip':'192.0.2.20'}))));
      assert.equal(responses.filter(r=>r.status===201).length,5);assert.equal(responses.filter(r=>r.status===429).length,1);
      const rates=await db.prepare('SELECT * FROM cn_general_enquiry_limits').all();assert.ok(rates.results.every(r=>/^[0-9a-f]{64}$/.test(r.bucket)));
    });
    await t.test('inbox pagination has no repeats and returns bounded pages',async()=>{
      for(let n=0;n<25;n++)await db.prepare('INSERT INTO cn_general_enquiries(id,fingerprint,name,email,subject,message,created_at,updated_at,consent_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(randomUUID(),'test','Pagination Person','test@example.com','Feedback','Synthetic pagination fixture',1,1,1).run();
      const first=await (await handle(staff('/api/staff/enquiries'))).json();assert.equal(first.items.length,25);assert.ok(first.next);
      const second=await (await handle(staff('/api/staff/enquiries?before='+first.next))).json();assert.equal(second.items.length,6);assert.equal(second.next,null);
      assert.equal(new Set([...first.items,...second.items].map(r=>r.id)).size,31);
    });
  } finally {await mf.dispose();await rm(dir,{recursive:true,force:true});}
});

test('missing storage or configuration never returns a receipt',async()=>{
  assert.equal((await enquiriesResponse(request('/api/enquiries','POST',sample()),{})).status,503);
  const response=await enquiriesResponse(request('/api/enquiries','POST',sample()),{...auth,DB:{prepare(){throw Error('private database detail')}}});
  assert.equal(response.status,503);assert.ok(!(await response.text()).includes('private database detail'));
});

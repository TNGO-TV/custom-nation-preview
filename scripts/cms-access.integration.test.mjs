import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { staffAccessPlugin, seal } from './staff-access.mjs';

test('real HTTP middleware protects records and permits authorised CMS draft edits', async () => {
  const original = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), 'cn-cms-access-'));
  mkdirSync(join(directory, '.local-data'));mkdirSync(join(directory, 'src/lib'), { recursive: true });
  writeFileSync(join(directory, '.local-data/cms-ledger.json'), JSON.stringify({ records: [] }));
  writeFileSync(join(directory, '.local-data/workspace-ledger.json'), JSON.stringify({ clients: [{ id:'private-test',name:'PRIVATE-TEST-CUSTOMER' }] }));
  writeFileSync(join(directory, 'src/lib/catalogue-data.json'), JSON.stringify({ brands:[],collection:[] }));
  process.chdir(directory);
  const { cmsApiPlugin } = await import('./cms-api-plugin.mjs');
  const chain = [];
  const server = createServer((req,res) => {
    let index=0;
    const next=()=> { const fn=chain[index++]; if(fn) fn(req,res,next);else {res.statusCode=404;res.end();} };
    next();
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin=`http://127.0.0.1:${server.address().port}`;
  process.env.AUTH_SECRET='integration-test-secret-'.repeat(3);
  process.env.CUSTOM_NATION_PUBLIC_ORIGIN=origin;
  process.env.CUSTOM_NATION_ADMIN_EMAILS='editor@example.com';
  const mock={middlewares:{use:fn=>chain.push(fn)}};
  staffAccessPlugin().configureServer(mock);cmsApiPlugin().configureServer(mock);
  const cookie='cn_staff_session='+seal({sub:'test',email:'editor@example.com',exp:Math.floor(Date.now()/1000)+600},'staff',process.env.AUTH_SECRET);
  try {
    for(const path of ['/api/workspace?view=staff','/api/workspace?document=test','/api/content']) {
      const result=await fetch(origin+path);assert.equal(result.status,401);assert.ok(!(await result.text()).includes('PRIVATE-TEST-CUSTOMER'));
    }
    const allowed=await fetch(origin+'/api/workspace?view=staff',{headers:{cookie}});
    assert.equal(allowed.status,200);assert.equal((await allowed.json()).user.email,'editor@example.com');
    const body=JSON.stringify({action:'save',kind:'page',slug:'home',revision:0,content:{name:'Homepage',heroTitleLine1:'Test draft'}});
    const denied=await fetch(origin+'/api/content',{method:'POST',headers:{cookie,'content-type':'application/json',origin:'https://attacker.example'},body});
    assert.equal(denied.status,403);
    const saved=await fetch(origin+'/api/content',{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body});
    assert.equal(saved.status,200);assert.equal((await saved.json()).revision,1);
    const records=JSON.parse(readFileSync(join(directory,'.local-data/cms-ledger.json'),'utf8')).records;
    assert.equal(records[0].draft.heroTitleLine1,'Test draft');assert.equal(records[0].published,null);
    const stale=await fetch(origin+'/api/content',{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body});assert.equal(stale.status,409);
    const deniedFile=await fetch(origin+'/.local-data/workspace-ledger.json',{headers:{cookie}});assert.equal(deniedFile.status,404);
  } finally { server.closeAllConnections();await new Promise(resolve=>server.close(resolve));process.chdir(original);rmSync(directory,{recursive:true,force:true}); }
});

#!/usr/bin/env node
// Actual gate-on Worker acceptance, synthetic identity/records on loopback only.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { seal } from './staff-access.mjs';
const origin=process.argv[2] || 'http://127.0.0.1:18973';
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Local synthetic acceptance only.');
const cookie='cn_staff_session='+seal({sub:'release-fixture',email:'release@example.invalid',name:'Release Fixture',exp:Math.floor(Date.now()/1000)+600},'staff','local-release-fixture-secret-at-least-32-characters');
const headers={cookie,origin,'content-type':'application/json'};
const slug='gated-release-check-'+Date.now();
const content={slug,name:'Local gated acceptance',description:'Synthetic editorial check',body:'Synthetic gated publication sentinel',publishedAt:'2026-09-15'};
const checks=[];
const post=body=>fetch(origin+'/api/content',{method:'POST',headers,body:JSON.stringify(body)});
let response=await post({action:'save',kind:'article',slug,revision:0,content});assert.equal(response.status,200);assert.equal((await response.json()).revision,1);
checks.push('Staff can save a draft while Coming Soon is on');
response=await post({action:'publish',kind:'article',slug,revision:1});assert.equal(response.status,200);await response.arrayBuffer();
response=await fetch(origin+'/api/public/content',{headers:{cookie}});assert.equal(response.status,200);assert.equal((await response.json()).articles.find(a=>a.slug===slug).body,content.body);
checks.push('Signed staff can verify the published snapshot without opening the website');
for(const path of ['/api/public/content','/_serverFn/non-public-transport']) {
 response=await fetch(origin+path);assert.equal(response.status,503);assert(!String(await response.text()).includes(content.body));
}
checks.push('Anonymous JSON and framework RPC publication transports stay closed');
response=await fetch(origin+'/api/enquiries',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{}'});assert.equal(response.status,400);await response.arrayBuffer();
response=await fetch(origin+'/enquiries',{redirect:'manual'});assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/');
checks.push('Homepage enquiry POST reaches the existing chain; /enquiries stays behind Coming Soon');
response=await fetch(origin+'/api/staff/enquiries',{headers:{cookie}});assert.equal(response.status,200);await response.arrayBuffer();
checks.push('Protected staff enquiry inbox remains available');
response=await post({action:'unpublish',kind:'article',slug,revision:2});assert.equal(response.status,200);await response.arrayBuffer();
response=await fetch(origin+'/api/public/content',{headers:{cookie}});assert(!(await response.json()).articles.some(a=>a.slug===slug));
checks.push('Staff unpublish remains durable and removes the publication');
await mkdir('.local-data/release-evidence',{recursive:true});
const report={at:new Date().toISOString(),origin,synthetic:true,ok:true,checks};
await writeFile('.local-data/release-evidence/gated-cms.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));

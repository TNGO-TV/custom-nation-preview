#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { seal } from './staff-access.mjs';
const origin=process.argv[2] || 'http://127.0.0.1:18973';
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Synthetic staff checks are local only.');
const out='.local-data/release-evidence/availability';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const checks=[];
try {
 const page=await browser.newPage({viewport:{width:390,height:844}});
 for(const path of ['/customise','/account','/account/documents/local-fixture','/experience']) {
  const requests=[];const record=r=>requests.push(new URL(r.url()).pathname);page.on('request',record);
  const response=await page.goto(origin+path,{waitUntil:'networkidle'});
  assert.equal(response.status(),200);await page.getByRole('heading',{name:'NOT AVAILABLE YET.'}).waitFor();
  assert.equal(await page.locator('input,textarea,form').count(),0);
  assert(!requests.some(p=>/^\/api\/(auth|quote|workspace)/.test(p)));
  await page.screenshot({path:`${out}/${path.replaceAll('/','_')}.png`,fullPage:true});
  checks.push({path,formsMounted:false,privateClientRequests:false,ok:true});page.off('request',record);
 }
 await page.goto(origin+'/contact',{waitUntil:'networkidle'});
 await page.getByRole('link',{name:'Send a general enquiry',exact:true}).first().click();
 await page.waitForURL(origin+'/enquiries');await page.getByLabel('Your message').waitFor();
 checks.push({name:'Contact navigation opens standalone enquiry form',ok:true});
 const token=seal({sub:'release-fixture',email:'release@example.invalid',name:'Release Fixture',exp:Math.floor(Date.now()/1000)+600},'staff','local-release-fixture-secret-at-least-32-characters');
 await page.context().addCookies([{name:'cn_staff_session',value:token,url:origin,httpOnly:true,sameSite:'Lax'}]);
 await page.goto(origin+'/operations',{waitUntil:'networkidle'});
 await page.getByRole('link',{name:'General enquiries',exact:true}).click();
 await page.waitForURL(origin+'/operations/enquiries');
 checks.push({name:'Mobile staff navigation opens protected enquiry inbox',ok:true});
 const report={at:new Date().toISOString(),ok:true,checks};await writeFile(`${out}/results.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
} finally {await browser.close();}

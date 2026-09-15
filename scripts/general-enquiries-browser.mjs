// Run only against a local built Worker with the synthetic settings in GENERAL-ENQUIRIES-STATUS.md.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { seal } from './staff-access.mjs';

const origin=process.env.ENQUIRY_PREVIEW_ORIGIN || 'http://127.0.0.1:18976';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Synthetic submissions are only permitted on a local preview.');
const directory='.local-data/enquiry-evidence';await mkdir(directory,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const result={layouts:[],errors:[],submitted:false,statusSaved:false};
try {
  const page=await browser.newPage();page.on('pageerror',e=>result.errors.push(e.message));
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});const response=await page.goto(origin+'/enquiries',{waitUntil:'networkidle'});assert.equal(response.status(),200);
    const metrics=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length}));
    assert.equal(metrics.overflow,false);assert.equal(metrics.brokenImages,0);result.layouts.push({width,...metrics});
  }
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:directory+'/form-mobile.png',fullPage:true});
  await page.getByLabel('Full name').fill('Synthetic Browser Person');await page.getByLabel('Email address').fill('browser-fixture@example.com');
  await page.getByLabel('Contact number').fill('+27 12 345 6789');
  const subject='Browser feedback '+Date.now();await page.getByLabel('Subject',{exact:true}).fill(subject);
  const message='General feedback, shown as text: <img src=x onerror=alert(1)>.';await page.getByLabel('Your message').fill(message);await page.getByRole('checkbox').check();
  const received=page.waitForResponse(r=>r.url()===origin+'/api/enquiries'&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Send message',exact:true}).click();assert.equal((await received).status(),201);
  await page.getByRole('heading',{name:'Your message has been received.'}).waitFor();result.submitted=true;
  const id=await page.locator('#reference').innerText();assert.match(id,/^[0-9a-f-]{36}$/);
  await page.screenshot({path:directory+'/received-mobile.png',fullPage:true});
  const anon=await page.request.get(origin+'/api/staff/enquiries');assert.equal(anon.status(),401);
  const token=seal({sub:'synthetic-staff',email:'staff@example.com',exp:Math.floor(Date.now()/1000)+600},'staff',process.env.ENQUIRY_TEST_SECRET || 'local-test-only-enquiries-secret-1234567890');
  await page.context().addCookies([{name:'cn_staff_session',value:token,url:origin,httpOnly:true,sameSite:'Lax'}]);
  const inbox=await page.goto(origin+'/operations/enquiries',{waitUntil:'networkidle'});assert.equal(inbox.status(),200);
  const card=page.locator('article').filter({has:page.getByRole('heading',{name:subject})});await card.waitFor();
  await card.getByText('Read message',{exact:true}).click();assert.equal(await card.locator('.message').innerText(),message);assert.equal(await card.locator('.message img').count(),0);
  await card.getByRole('combobox').selectOption('in_progress');await card.getByRole('button',{name:'Save status'}).click();await card.getByText('Status saved.',{exact:true}).waitFor();
  await page.reload({waitUntil:'networkidle'});assert.equal(await card.getByRole('combobox').inputValue(),'in_progress');result.statusSaved=true;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:directory+'/inbox-mobile.png',fullPage:true});
  assert.deepEqual(result.errors,[]);
  await writeFile(directory+'/browser.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
} finally {await browser.close();}

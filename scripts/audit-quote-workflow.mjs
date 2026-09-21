// Isolated loopback-only audit. Creates synthetic records; never point at production.
import { seal } from './staff-access.mjs';
import { writeFile } from 'node:fs/promises';
const base=process.argv[2] || 'http://127.0.0.1:18901';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Loopback-only audit');
const cookie='cn_staff_session='+seal({sub:'infra-test',email:'infra-test@example.invalid',exp:Math.floor(Date.now()/1000)+3600},'staff','local-infrastructure-test-secret-32-characters');
const results=[];
async function request(path,body,staff=false) {
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{origin:base,...(body===undefined?{}:{'content-type':'application/json'}),...(staff?{cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,body:await r.json()};
}
function check(name,ok,evidence){results.push({name,ok,evidence});console.log(JSON.stringify(results.at(-1)));}
const quote=await request('/api/quote',{fullName:'TEST infrastructure local',email:'test@example.invalid',phone:'0000000000',lines:[{name:'TEST workflow only',priceCents:0}],message:'Local synthetic test',acceptTerms:true});
check('Quote submission accepted',quote.status===200 && Boolean(quote.body.id),{status:quote.status});
const id=quote.body.id;
let w=await request('/api/workspace',undefined,true);
check('Quote visible to staff',w.status===200&&w.body.quoteRequests?.some(q=>q.id===id),{status:w.status});
const before={documents:w.body.documents.length,outbox:w.body.outbox.length,journeys:w.body.journeys.length};
await request('/api/quote',{action:'update-status',id,status:'quoted',totalCents:123450},true);
w=await request('/api/workspace',undefined,true);
check('Price saved',w.body.quoteRequests.find(q=>q.id===id)?.total_cents===123450,{});
check('Send quotation creates a document or delivery job',w.body.documents.length>before.documents||w.body.outbox.length>before.outbox,{documentsAdded:w.body.documents.length-before.documents,outboxAdded:w.body.outbox.length-before.outbox});
await request('/api/quote',{action:'update-status',id,status:'accepted'},true);
w=await request('/api/workspace',undefined,true);
check('Ops Accept and open journey actually opens a journey',w.body.journeys.length>before.journeys,{journeysAdded:w.body.journeys.length-before.journeys});
const portal=await request('/api/workspace?email=test@example.invalid');
check('Client portal can retrieve its workspace',portal.status===200,{status:portal.status,error:portal.body.error});
const invalid=await request('/api/quote',{});
check('Empty quote is rejected',invalid.status>=400,{status:invalid.status});
const unknown=await request('/api/quote',{action:'misspelled-action'});
check('Unknown action is rejected',unknown.status>=400,{status:unknown.status});
const unauth=await request('/api/quote',{action:'update-status',id,status:'closed'});
check('Staff quote actions reject anonymous users',unauth.status===401,{status:unauth.status});
const bad=await request('/api/quote',{action:'update-status',id,status:'not-a-real-status',totalCents:-1},true);
check('Invalid staff status/amount is rejected',bad.status>=400,{status:bad.status});
const messages=await request('/api/workspace',{action:'message',clientId:'test',body:'local test'},true);
check('Message action is implemented',messages.status===200,{status:messages.status,error:messages.body.error});
const qbo=await request('/api/quote',{action:'send-to-quickbooks',id},true);
check('Unconnected QBO fails explicitly',qbo.status===400,{status:qbo.status,error:qbo.body.error});
await writeFile('/tmp/cn-infra-local-results.json',JSON.stringify(results,null,2));

process.exitCode = results.every(item => item.ok) ? 0 : 1;

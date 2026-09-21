// Isolated loopback-only audit. Creates synthetic records; never point at production.
import { seal } from './staff-access.mjs';
import { writeFile } from 'node:fs/promises';
const base=process.argv[2] || 'http://127.0.0.1:18901';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Loopback-only audit');
const cookie='cn_staff_session='+seal({sub:'infra-test',email:'infra-test@example.invalid',exp:Math.floor(Date.now()/1000)+3600},'staff','local-infrastructure-test-secret-32-characters');
const payload={fullName:'LOCAL TEST concurrency',email:'concurrency@example.invalid',lines:[],acceptTerms:true};
const responses=await Promise.all(Array.from({length:8},(_,i)=>fetch(base+'/api/quote',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({...payload,message:'LOCAL concurrent '+i})}).then(r=>r.json())));
const ids=responses.map(r=>r.id);
const w=await fetch(base+'/api/workspace',{headers:{cookie}}).then(r=>r.json());
const retained=w.quoteRequests.filter(q=>ids.includes(q.id)).length;
const report={submitted:8,acknowledged:ids.filter(Boolean).length,retained,pass:retained===8};
await writeFile('/tmp/cn-infra-concurrency-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));

process.exitCode = report.pass ? 0 : 1;

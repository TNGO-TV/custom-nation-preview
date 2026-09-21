// Offline contract check: fetch is mocked; no QBO requests or real credentials.
const fs=require('node:fs');
const ts=require('typescript');
const file=require('node:path').resolve(__dirname, '../server/quickbooks.ts');
let source=fs.readFileSync(file,'utf8').replace('import { env } from "cloudflare:workers";', 'const env = { QBO_ENVIRONMENT: "sandbox" };');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('exports','require','module',code)(mod.exports,require,mod);
let estimate;
global.fetch=async(url,options)=>{
 if(url.includes('/query?'))return Response.json({QueryResponse:{Customer:[{Id:'test-customer'}]}});
 if(url.endsWith('/estimate')){estimate=JSON.parse(options.body);return Response.json({Estimate:{Id:'test-estimate'}});}
 throw Error('Unexpected call');
};
const db={prepare(){return{first:async()=>({realm_id:'test-company',access_token:'dummy-only',refresh_token:'dummy-only',expires_at:new Date(Date.now()+3600000).toISOString()})}}};
(async()=>{
 await mod.exports.sendQuoteToQuickBooks(db,{id:'test-quote',full_name:'TEST',email:'test@example.invalid',phone:'',line_items_json:JSON.stringify([{name:'TEST configuration',priceCents:0}]),total_cents:123450});
 const result={localMockOnly:true,storedQuoteTotal:1234.50,estimateLineTotal:estimate.Line.reduce((n,l)=>n+l.Amount,0),allLinesHaveItemRef:estimate.Line.every(l=>Boolean(l.SalesItemLineDetail.ItemRef)),externalRequests:0};
 fs.writeFileSync('/tmp/cn-qbo-contract-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));process.exitCode = result.estimateLineTotal === result.storedQuoteTotal && result.allLinesHaveItemRef ? 0 : 1;
})();

import { createHmac, randomUUID } from 'node:crypto';
import { accessResponse, config, staffUser } from './staff-access.mjs';
import { enquiryPage, inboxPage } from './general-enquiries-ui.mjs';

const STATUSES = new Set(['new', 'in_progress', 'closed']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PATHS = new Set(['/enquiries', '/operations/enquiries', '/api/enquiries', '/api/staff/enquiries']);
export class EnquiryError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (status, body, extra = {}) => Response.json(body, { status, headers: {
  'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', ...extra,
} });
const authEnvironment = (env) => Object.fromEntries(Object.entries(env).filter(([,value]) => typeof value === 'string'));
const hash = (value, secret) => createHmac('sha256', secret).update(value).digest('hex');

export async function enquiryJson(request) {
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) throw new EnquiryError(415, 'Use the enquiry form to send your message.');
  if (Number(request.headers.get('content-length') || 0) > 16384) throw new EnquiryError(413, 'Your message is too long.');
  if (!request.body) throw new EnquiryError(400, 'A message is required.');
  const reader = request.body.getReader(); const chunks = []; let length = 0;
  try {
    while (true) {
      const {done,value} = await reader.read(); if (done) break;
      length += value.length;
      if (length > 16384) { await reader.cancel(); throw new EnquiryError(413, 'Your message is too long.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.length; }
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error();
    return body;
  } catch { throw new EnquiryError(400, 'The message could not be read. Please try again.'); }
}

function field(body, key, min, max) {
  const value = typeof body[key] === 'string' ? body[key].trim() : '';
  const control = [...value].some(char => { const code=char.charCodeAt(0); return code===127 || (code<32 && ![9,10,13].includes(code)); });
  if (value.length < min || value.length > max || control) throw new EnquiryError(400, `Please check the ${key} field.`);
  return value;
}
export function validateEnquiry(body) {
  if (!UUID.test(body.id || '')) throw new EnquiryError(400, 'Please reload the form and try again.');
  if (body.consent !== true) throw new EnquiryError(400, 'Please agree that we may use your details to respond.');
  const name=field(body,'name',2,120), email=field(body,'email',3,254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new EnquiryError(400, 'Please enter a valid email address.');
  const phone=field(body,'phone',0,32);
  if (phone && !/^[+\d\s().-]{5,32}$/.test(phone)) throw new EnquiryError(400, 'Please check the phone number.');
  return {id:body.id,name,email,phone,subject:field(body,'subject',2,160),message:field(body,'message',5,3000)};
}

export async function saveEnquiry(db, body, {ip, secret, now = Date.now()}) {
  const item=validateEnquiry(body);
  if (typeof body.website === 'string' && body.website.trim()) throw new EnquiryError(400, 'The message could not be accepted.');
  const fingerprint=hash(JSON.stringify(item),secret);
  const existing=await db.prepare('SELECT fingerprint FROM cn_general_enquiries WHERE id = ?').bind(item.id).first();
  if (existing) {
    if (existing.fingerprint !== fingerprint) throw new EnquiryError(409, 'This form was already used for another message. Please reload it.');
    return {id:item.id,duplicate:true};
  }
  // No raw IP is stored. An atomic upsert limits concurrent submissions too.
  const hour=Math.floor(now/3600000);
  const bucket=hash(`enquiry:${ip || 'unknown'}:${hour}`,secret);
  const rate=await db.prepare(`INSERT INTO cn_general_enquiry_limits(bucket,count,expires_at) VALUES (?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<5 RETURNING count`).bind(bucket,(hour+2)*3600000).first();
  if (!rate) throw new EnquiryError(429, 'Too many messages have been sent. Please try again later or contact the team by email.');
  const results=await db.batch([
    db.prepare(`INSERT INTO cn_general_enquiries(id,fingerprint,name,email,phone,subject,message,created_at,updated_at,consent_at)
      VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(item.id,fingerprint,item.name,item.email,item.phone,item.subject,item.message,now,now,now),
    db.prepare('DELETE FROM cn_general_enquiry_limits WHERE bucket IN (SELECT bucket FROM cn_general_enquiry_limits WHERE expires_at < ? LIMIT 100)').bind(now),
  ]);
  if (results[0].meta.changes === 0) {
    const row=await db.prepare('SELECT fingerprint FROM cn_general_enquiries WHERE id = ?').bind(item.id).first();
    if (row?.fingerprint !== fingerprint) throw new EnquiryError(409, 'This form was already used. Please reload it.');
  }
  return {id:item.id,duplicate:results[0].meta.changes === 0};
}

export async function listEnquiries(db, url) {
  const status=url.searchParams.get('status') || 'all';
  if (status !== 'all' && !STATUSES.has(status)) throw new EnquiryError(400, 'Unknown enquiry status.');
  const cursor=url.searchParams.get('before');
  let before=Number.MAX_SAFE_INTEGER, id='~';
  if (cursor) {
    const parts=cursor.split('_');before=Number(parts[0]);id=parts[1];
    if (parts.length!==2 || !Number.isSafeInteger(before) || before<0 || !UUID.test(id || '')) throw new EnquiryError(400,'Invalid page cursor.');
  }
  const rows=await db.prepare(`SELECT id,name,email,phone,subject,message,status,revision,created_at,updated_at FROM cn_general_enquiries
    WHERE (? = 'all' OR status = ?) AND (created_at < ? OR (created_at = ? AND id < ?))
    ORDER BY created_at DESC,id DESC LIMIT 26`).bind(status,status,before,before,id).all();
  const items=rows.results.slice(0,25); const last=items.at(-1);
  return {items,next:rows.results.length>25 ? `${last.created_at}_${last.id}` : null};
}

export async function updateEnquiry(db, body, actor, now=Date.now()) {
  if (!UUID.test(body.id || '') || !Number.isSafeInteger(body.revision) || body.revision<1 || !STATUSES.has(body.status)) throw new EnquiryError(400,'Please check the enquiry and status.');
  const eventId=randomUUID();
  // changes() refers to the immediately preceding UPDATE within this atomic batch.
  const [updated]=await db.batch([
    db.prepare('UPDATE cn_general_enquiries SET status=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(body.status,now,body.id,body.revision),
    db.prepare(`INSERT INTO cn_general_enquiry_events(id,enquiry_id,revision,status,actor,created_at)
      SELECT ?,id,revision,status,?,? FROM cn_general_enquiries WHERE id=? AND changes()=1`).bind(eventId,actor,now,body.id),
  ]);
  if (updated.meta.changes!==1) throw new EnquiryError(409,'This enquiry changed. Refresh the inbox before saving again.');
  return {id:body.id,status:body.status,revision:body.revision+1};
}

/** Runs before the broader API guard; every staff operation reuses the existing auth boundary. */
export async function enquiriesResponse(request, env) {
  let path;
  try { path=decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/,'') || '/'; } catch { return null; }
  if (!PATHS.has(path)) return null;
  const authEnv=authEnvironment(env), cfg=config(authEnv);
  const isStaff=path==='/operations/enquiries' || path==='/api/staff/enquiries';
  if (isStaff) {
    const denied=await accessResponse(request,{env:authEnv});
    if (denied) return denied;
    if (!staffUser(request,authEnv)) return json(401,{error:'Staff sign-in required.'});
  }
  if (path==='/enquiries' || path==='/operations/enquiries') {
    if (!['GET','HEAD'].includes(request.method)) return json(405,{error:'Method not allowed.'},{allow:'GET, HEAD'});
    const response=path==='/enquiries' ? enquiryPage() : inboxPage();
    return request.method==='HEAD' ? new Response(null,response) : response;
  }
  const allowed=path==='/api/enquiries' ? ['POST'] : ['GET','PATCH'];
  if (!allowed.includes(request.method)) return json(405,{error:'Method not allowed.'},{allow:allowed.join(', ')});
  if (!cfg || !env.DB) return json(503,{error:'Enquiries are temporarily unavailable. Please email info@customnation.co.za.'});
  if (request.method!=='GET' && (request.headers.get('origin')!==cfg.origin || ['cross-site','none'].includes(request.headers.get('sec-fetch-site')))) return json(403,{error:'Request origin rejected.'});
  try {
    if (path==='/api/enquiries') {
      const result=await saveEnquiry(env.DB,await enquiryJson(request),{ip:request.headers.get('cf-connecting-ip'),secret:cfg.secret});
      return json(result.duplicate?200:201,{id:result.id,message:'Your message has been received.'});
    }
    if (request.method==='GET') return json(200,await listEnquiries(env.DB,new URL(request.url)));
    return json(200,await updateEnquiry(env.DB,await enquiryJson(request),staffUser(request,authEnv).email));
  } catch (error) {
    if (error instanceof EnquiryError) return json(error.status,{error:error.message},error.status===429?{'retry-after':'3600'}:{});
    // Do not log the submitted message, contact details or underlying SQL exception.
    console.error('[general-enquiries] Storage operation unavailable.');
    return json(503,{error:'Your request could not be completed. Please try again or email info@customnation.co.za.'});
  }
}

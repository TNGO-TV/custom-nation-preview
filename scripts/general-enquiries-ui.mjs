import { randomBytes, randomUUID } from 'node:crypto';

const styles = `
*{box-sizing:border-box}body{margin:0;background:#f9f8f5;color:#1a201d;font:16px/1.6 system-ui,sans-serif}a{color:inherit;text-underline-offset:4px}header{background:#1a201d;color:#f9f8f5}header>div{max-width:1080px;margin:auto;padding:20px 24px;display:flex;align-items:center;justify-content:space-between;gap:20px}header img{width:160px;height:auto}main{max-width:820px;margin:64px auto;padding:0 24px 70px}.eyebrow{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#ad322c;font-weight:700}h1{font-size:clamp(34px,7vw,58px);line-height:1.1;margin:12px 0 22px}h2{font-size:24px;line-height:1.25;margin:0 0 12px}p{max-width:66ch}.intro{color:#59605a;margin-bottom:32px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}label{display:block;font-weight:600;margin-bottom:6px}input,textarea,select{width:100%;font:inherit;color:inherit;background:white;border:1px solid #a8afa7;border-radius:3px;padding:12px;min-height:48px}textarea{min-height:170px;resize:vertical}.field{margin-bottom:22px}button,.button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;background:#ad322c;color:white;border:1px solid #ad322c;border-radius:3px;font:600 16px/1.4 system-ui;padding:12px 22px;cursor:pointer;text-decoration:none}button:disabled{opacity:.65;cursor:wait}button.secondary{background:transparent;color:#1a201d;border-color:#a8afa7}:focus-visible{outline:3px solid #ad322c;outline-offset:3px}.check{display:flex;align-items:flex-start;gap:12px;font-size:14px;font-weight:400}.check input{width:20px;height:20px;min-height:20px;margin-top:3px;flex:none}.notice{padding:16px;background:#edf0e8;border-left:4px solid #6b795f;margin:22px 0;overflow-wrap:anywhere}.error{border-color:#ad322c;background:#faece8}[hidden]{display:none!important}.trap{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}.small{font-size:13px;color:#626960}.actions{display:flex;gap:14px;flex-wrap:wrap;align-items:center}.filters{display:flex;gap:16px;align-items:end;margin:30px 0}.filters label{flex:1}.filters button{margin-bottom:0}.entry{padding:24px;background:white;border:1px solid #d9ddd5;border-radius:4px;margin:18px 0}.entry h2{overflow-wrap:anywhere}.entry p{margin:8px 0;overflow-wrap:anywhere}.message{white-space:pre-wrap;padding:16px;background:#f9f8f5;border-radius:3px}.badge{display:inline-block;background:#edf0e8;padding:3px 10px;font-size:13px;border-radius:3px}.entry form{display:flex;gap:12px;align-items:end;margin-top:22px}.entry form label{flex:1}.entry form button{flex:none}.empty{padding:36px 0;color:#59605a}.skip{position:absolute;top:-100px}.skip:focus{top:0;background:white;color:#1a201d;padding:12px;z-index:10}footer{border-top:1px solid #d9ddd5;padding:22px 24px;text-align:center;font-size:13px;color:#626960}summary{cursor:pointer;font-weight:600;margin-top:12px}@media(max-width:600px){main{margin-top:38px}.grid{grid-template-columns:1fr;gap:0}header>div{padding:18px}header img{width:138px}.entry{padding:18px}.entry form,.filters{align-items:stretch;flex-direction:column}.filters{gap:10px}.actions>button{width:100%}}`;

function publicScript() {
  const form=document.querySelector('#enquiry-form'), notice=document.querySelector('#feedback'), button=form.querySelector('button[type=submit]');
  form.addEventListener('submit',async(event)=>{
    event.preventDefault(); if(!form.reportValidity())return;
    button.disabled=true;button.textContent='Sending…';notice.hidden=true;
    const values=Object.fromEntries(new FormData(form));values.consent=form.elements.consent.checked;
    try {
      const response=await fetch('/api/enquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(values)});
      const body=await response.json();
      if(!response.ok)throw Error(body.error||'Your message could not be sent. Please try again.');
      form.hidden=true;document.querySelector('#received').hidden=false;
      document.querySelector('#reference').textContent=body.id;
      document.querySelector('#received-title').focus();
    } catch(error) {
      notice.textContent=error.message||'Your message could not be sent. Please try again.';notice.hidden=false;notice.focus();
    } finally {button.disabled=false;button.textContent='Send message';}
  });
}

function staffScript() {
  const list=document.querySelector('#enquiries'), notice=document.querySelector('#feedback'), filter=document.querySelector('#status-filter'), more=document.querySelector('#load-more'), refresh=document.querySelector('#refresh');
  const labels={new:'New',in_progress:'In progress',closed:'Closed'};let next=null,busy=false;
  const element=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const showError=message=>{notice.textContent=message;notice.hidden=false;};
  async function request(url,options){const response=await fetch(url,{cache:'no-store',...options});const body=await response.json();if(!response.ok)throw Error(body.error||'The inbox could not be loaded.');return body;}
  function card(item) {
    const article=element('article',undefined,'entry');article.append(element('span',labels[item.status],'badge'),element('h2',item.subject));
    article.append(element('p',item.name),element('p',item.email),element('p',item.phone||'No phone number provided','small'));
    article.append(element('p','Received '+new Date(item.created_at).toLocaleString(),'small'));
    const details=element('details');details.append(element('summary','Read message'),element('p',item.message,'message'));article.append(details);
    const form=element('form'), label=element('label','Status'), select=element('select'), button=element('button','Save status');
    select.setAttribute('aria-label','Status for '+item.subject);
    for(const [value,text] of Object.entries(labels)){const option=element('option',text);option.value=value;select.append(option);}select.value=item.status;
    label.append(select);button.type='submit';form.append(label,button);article.append(form);
    const localNotice=element('p',undefined,'small');localNotice.setAttribute('role','status');article.append(localNotice);
    form.addEventListener('submit',async(event)=>{
      event.preventDefault();button.disabled=true;select.disabled=true;localNotice.textContent='Saving…';
      try {
        const body=await request('/api/staff/enquiries',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:item.id,revision:item.revision,status:select.value})});
        item.revision=body.revision;item.status=body.status;article.querySelector('.badge').textContent=labels[item.status];localNotice.textContent='Status saved.';
        if(filter.value!=='all'&&filter.value!==item.status)article.remove();
      }catch(error){localNotice.textContent=error.message;}finally{button.disabled=false;select.disabled=false;}
    });
    return article;
  }
  async function load(append=false) {
    if(busy)return;busy=true;more.disabled=true;refresh.disabled=true;filter.disabled=true;notice.hidden=true;list.setAttribute('aria-busy','true');
    try {
      const query=new URLSearchParams({status:filter.value});if(append&&next)query.set('before',next);
      const body=await request('/api/staff/enquiries?'+query);
      if(!append)list.replaceChildren();for(const item of body.items)list.append(card(item));next=body.next;more.hidden=!next;
      if(!list.children.length)list.append(element('p','No enquiries in this view.','empty'));
    }catch(error){showError(error.message);}finally{busy=false;more.disabled=false;refresh.disabled=false;filter.disabled=false;list.setAttribute('aria-busy','false');}
  }
  refresh.addEventListener('click',()=>load());filter.addEventListener('change',()=>load());more.addEventListener('click',()=>load(true));load();
}

function page(title,body,script,staff=false) {
  const nonce=randomBytes(18).toString('base64');
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Custom Nation</title><link rel="icon" href="/favicon.svg"><style nonce="${nonce}">${styles}</style></head><body><a class="skip" href="#main">Skip to content</a><header><div><a href="/" aria-label="Custom Nation home"><img src="/images/custom-nation-logo.png" width="320" height="180" alt="Custom Nation"></a><a href="${staff?'/operations':'/'}">${staff?'Staff workspace':'Back to website'}</a></div></header><main id="main">${body}</main><footer>Custom Nation · <a href="/privacy">Privacy</a></footer><script nonce="${nonce}">(${script.toString()})();</script></body></html>`;
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin','content-security-policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`}});
}

export function enquiryPage() {
  return page('Get in touch',`<div class="eyebrow">Custom Nation / Contact</div><h1>Get in touch.</h1><p class="intro">Have a general question or feedback? Leave a message for the team.</p><div id="feedback" class="notice error" role="alert" tabindex="-1" hidden></div><form id="enquiry-form"><input type="hidden" name="id" value="${randomUUID()}"><div class="grid"><div class="field"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" required minlength="2" maxlength="120"></div><div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="254"></div></div><div class="field"><label for="phone">Contact number <span class="small">(optional)</span></label><input id="phone" name="phone" type="tel" autocomplete="tel" maxlength="32"></div><div class="field"><label for="subject">Subject</label><input id="subject" name="subject" required minlength="2" maxlength="160"></div><div class="field"><label for="message">Your message</label><textarea id="message" name="message" required minlength="5" maxlength="3000"></textarea></div><div class="trap" aria-hidden="true"><label for="website">Leave this field empty</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div><div class="field"><label class="check"><input type="checkbox" name="consent" required><span>I agree that Custom Nation may use these details to respond to my enquiry. <a href="/privacy">Privacy notice</a>.</span></label></div><div class="actions"><button type="submit">Send message</button><span class="small">Or email <a href="mailto:info@customnation.co.za">info@customnation.co.za</a></span></div></form><section id="received" hidden><h2 id="received-title" tabindex="-1">Your message has been received.</h2><p>Keep this reference for any follow-up: <strong id="reference"></strong></p><a class="button" href="/enquiries">Send another message</a></section><noscript><p>Please enable JavaScript to use this form, or email info@customnation.co.za.</p></noscript>`,publicScript);
}

export function inboxPage() {
  return page('Enquiry inbox',`<div class="eyebrow">Custom Nation / Staff</div><h1>Enquiry inbox.</h1><p class="intro">Read general messages and keep their status up to date.</p><div id="feedback" class="notice error" role="alert" hidden></div><div class="filters"><label for="status-filter">Show enquiries<select id="status-filter"><option value="all">All statuses</option><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select></label><button id="refresh" type="button" class="secondary">Refresh</button></div><section id="enquiries" aria-label="Enquiries" aria-busy="true"></section><button id="load-more" type="button" class="secondary" hidden>Load more</button><noscript><p>Please enable JavaScript to view the inbox.</p></noscript>`,staffScript,true);
}

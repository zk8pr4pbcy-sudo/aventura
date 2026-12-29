import {mail,valid} from './email.mjs';
// Fixed destinations only. Never log payloads, provider responses or addresses.
const path = '/api/requests';
const reply = (status, body = {success:false}) => Response.json(body, {
  status, headers:{'Cache-Control':'no-store'}
});
const execute = (env,sql,...args) => env.DB.prepare(sql).bind(...args).run();
const now = () => Math.floor(Date.now()/1000);

async function finish(env,ref,attempt,state) {
  await execute(env, "UPDATE requests SET payload=NULL,state=? WHERE ref=? AND attempts=?",state,ref,attempt);
}

async function deliver(env,ref) {
  const t = now();
  // A single atomic lease covers the initial worker and concurrent cron ticks.
  const row = await env.DB.prepare(
    "UPDATE requests SET due=?,attempts=attempts+1 WHERE ref=? AND state='queued' AND due<=? AND expires>? RETURNING payload,attempts"
  ).bind(t+180,ref,t,t).first();
  if (!row) return;
  const data = JSON.parse(row.payload);
  const outcome='cloudflare';
  {
    let receipt;
    try {
      receipt = await env.EMAIL.send({from:env.FROM,to:env.INBOX,...mail(data)});
    } catch (error) {
      if (error?.code === 'E_RECIPIENT_SUPPRESSED' || error?.name === 'E_RECIPIENT_SUPPRESSED') {
        receipt = {suppressedRecipients:[env.INBOX]};
      } else {
        console.error('intake_mail_retry',ref,row.attempts);
        await execute(env,"UPDATE requests SET due=? WHERE ref=? AND attempts=?",
          now()+Math.min(3600,60*2**Math.min(6,row.attempts-1)),ref,row.attempts);
        return;
      }
    }
    if(receipt?.suppressedRecipients?.length || receipt?.permanentBounces?.length) {
      // Keep the payload for manual recovery until expiry. Do not resend to a blocked inbox.
      await execute(env,"UPDATE requests SET state=? WHERE ref=? AND attempts=?",
        'blocked_after_'+outcome,ref,row.attempts);
      console.error('intake_mail_blocked',ref);
      return;
    }
  }
  await finish(env,ref,row.attempts,'accepted_cloudflare');
}

function allowedDestination(url,env) {
  return url.origin===env.ORIGIN ||
    url.origin==='https://aventura-intake-pilot.zk8pr4pbcy.workers.dev' ||
    url.origin==='https://api.aventuraksa.com';
}

function validFields(data) {
  const name=data.name;
  if (!name || name.length>200 || /[\p{Cc}]/u.test(name)) return false;
  const visible=name.replace(/[\s\p{Cf}]/gu,'');
  if (!visible || /^(?:https?:\/\/|www\.)/i.test(visible)) return false;
  if (data.form_kind==='event' || data.form_kind==='picks') {
    const {guests,attendance_date:date}=data;
    if (!/^\d+$/.test(guests) || Number(guests)<1 || Number(guests)>500) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const time=Date.parse(date);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===date;
  }
  return true;
}

async function accept(req,env,ctx) {
  const u = new URL(req.url);
  if (u.pathname===path && req.method==='GET' && allowedDestination(u,env) && env.DB && env.EMAIL && env.LIMIT && env.FROM && env.INBOX) {
    await env.DB.prepare("SELECT ref,state,attempts,expires,due,payload,fingerprint FROM requests LIMIT 0").bind().all();
    return reply(200,{service:'aventura-intake',version:'cf2'});
  }
  if (u.pathname !== path || req.method !== 'POST') return reply(404);
  if (!env.ORIGIN || req.headers.get('Origin') !== env.ORIGIN || !allowedDestination(u,env)) return reply(403);
  if (!env.DB || !env.EMAIL || !env.INBOX || !env.FROM || !env.LIMIT) return reply(503);
  if (!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP') || 'unknown'})).success) return reply(429);
  if (req.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415);
  if (!req.body || Number(req.headers.get('Content-Length'))>32768) return reply(413);
  const reader=req.body.getReader(), bytes=new Uint8Array(32768);
  let size=0;
  while(true) {
    const {done,value}=await reader.read();
    if(done) break;
    if(size+value.length>bytes.length) {await reader.cancel();return reply(413);}
    bytes.set(value,size);size+=value.length;
  }
  let input;
  try { input=JSON.parse(new TextDecoder().decode(bytes.subarray(0,size))); } catch {return reply(400);}
  if (!input || typeof input!=='object' || Array.isArray(input)) return reply(400);
  if (Object.hasOwn(input,'form_kind') && (typeof input.form_kind!=='string' || !input.form_kind.trim())) return reply(400);
  if (input._honey || input.privacy_consent!=='yes' || input.submissionChannel!=='email') return reply(400);
  const data=Object.fromEntries(Object.entries(input).filter(([key,val])=>
    /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key) && typeof val==='string' && val.trim()));
  const ref=data.request_reference;
  if (!/^AVE-\d{8}-[A-Z0-9]{4,32}$/.test(ref||'') || !validFields(data) ||
      !['ar','en','es'].includes(data.request_language) || !valid(data)) return reply(400);
  const payload=JSON.stringify(data);
  const identity=JSON.stringify(Object.keys(data).sort().filter(k=>k!=='privacy_consent_at' && k!=='interest_consent_at').map(k=>[k,data[k]]));
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity)))).join('.');
  const t=now();
  // Riyadh is UTC+03 year-round. A retry can cross local midnight.
  if (data.form_kind==='event' || data.form_kind==='picks') {
    const today=new Date((t+3*3600)*1000).toISOString().slice(0,10);
    if (data.attendance_date<today) {
      const prior=await env.DB.prepare('SELECT fingerprint FROM requests WHERE ref=? AND expires>?').bind(ref,t).first();
      if (!prior) return reply(400);
      if (prior.fingerprint!==fingerprint) return reply(409);
      return reply(202,{success:true,reference:ref,state:'accepted'});
    }
  }
  const result=await execute(env,"INSERT INTO requests(ref,fingerprint,payload,state,due,expires) VALUES(?,?,?,'queued',?,?) ON CONFLICT(ref) DO NOTHING",ref,fingerprint,payload,t,t+86400);
  if (result.meta.changes) {
    ctx.waitUntil(deliver(env,ref));
  } else {
    const existing=await env.DB.prepare('SELECT fingerprint FROM requests WHERE ref=? AND expires>?').bind(ref,t).first();
    if(existing?.fingerprint!==fingerprint) return reply(409);
  }
  return reply(202,{success:true,reference:ref,state:'accepted'});
}

export default {
  async fetch(req,env,ctx) {
    const cors = allowedDestination(new URL(req.url),env) && req.headers.get('Origin')===env.ORIGIN && new URL(req.url).pathname===path;
    let res;
    if (req.method==='OPTIONS' && cors) {
      res=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, GET','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}});
    } else {
      try { res=await accept(req,env,ctx); } catch { res=reply(503); }
    }
    if(cors) res.headers.set('Access-Control-Allow-Origin',env.ORIGIN);
    res.headers.set('Vary','Origin');
    return res;
  },
  async scheduled(event,env) {
    const t=now();
    const stale=await env.DB.prepare("SELECT ref FROM requests WHERE state='queued' AND expires<=?").bind(t).all();
    for (const row of stale.results) console.error('intake_expired',row.ref);
    await execute(env,'DELETE FROM requests WHERE expires<=?',t);
    const batch=await env.DB.prepare("SELECT ref FROM requests WHERE state='queued' AND due<=? ORDER BY due LIMIT 10").bind(t).all();
    await Promise.all(batch.results.map(row=>deliver(env,row.ref)));
  }
};

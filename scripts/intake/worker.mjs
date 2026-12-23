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

async function accept(req,env,ctx) {
  const u = new URL(req.url);
  if (u.pathname===path && req.method==='GET' && (u.origin===env.ORIGIN || u.origin==='https://aventura-intake-pilot.zk8pr4pbcy.workers.dev') && env.DB && env.EMAIL && env.LIMIT && env.FROM && env.INBOX) {
    await env.DB.prepare("SELECT ref,state,attempts,expires,due,payload,fingerprint FROM requests LIMIT 0").bind().all();
    return reply(200,{service:'aventura-intake',version:'cf2'});
  }
  if (u.pathname !== path || req.method !== 'POST') return reply(404);
  if (!env.ORIGIN || req.headers.get('Origin') !== env.ORIGIN || (u.origin !== env.ORIGIN && u.origin !== 'https://aventura-intake-pilot.zk8pr4pbcy.workers.dev')) return reply(403);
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
  if (!input || typeof input !== 'object' || Array.isArray(input) || input._honey || input.privacy_consent!=='yes' || input.submissionChannel!=='email') return reply(400);
  if (typeof input.name !== 'string' || input.name.length > 160 || /[\x00-\x1f\x7f]/.test(input.name)) return reply(400);
  // Keep contact fields single-line without restricting multilingual notes.
  for (const field of ['phone','email']) {
    if (input[field] != null && (typeof input[field] !== 'string' || /[\x00-\x1f\x7f]/.test(input[field]))) return reply(400);
  }
  const token=input.verification;
  delete input.verification;
  const data=Object.fromEntries(Object.entries(input).filter(([key,val])=>
    /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key) && typeof val==='string' && val.trim()));
  const ref=data.request_reference;
  if (!/^AVE-\d{8}-[A-Z0-9]{4,32}$/.test(ref||'') || !data.name ||
      !['ar','en','es'].includes(data.request_language) || !valid(data)) return reply(400);
  if (env.TURNSTILE_REQUIRED === "true" || env.TURNSTILE_SECRET) {
    if (!env.TURNSTILE_SECRET) return reply(503);
    if (typeof token !== 'string' || !token || token.length > 2048) return reply(403);
    const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token})
    });
    if (!response.ok) return reply(503);
    const result=await response.json();
    if (result.success!==true || result.action!=='intake' || result.hostname!==new URL(env.ORIGIN).hostname) return reply(403);
  }
  const payload=JSON.stringify(data);
  const identity=JSON.stringify(Object.keys(data).sort().filter(k=>k!=='privacy_consent_at' && k!=='interest_consent_at').map(k=>[k,data[k]]));
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity)))).join('.');
  const t=now();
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
    const cors = req.headers.get('Origin')===env.ORIGIN && new URL(req.url).pathname===path;
    let res;
    if (req.method==='OPTIONS' && cors) {
      res=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, GET','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}});
    } else {
      try { res=await accept(req,env,ctx); } catch { res=reply(503); }
    }
    if(cors) res.headers.set('Access-Control-Allow-Origin',env.ORIGIN);
    res.headers.set('X-Frame-Options','DENY');
    res.headers.set('X-Robots-Tag','noindex, nofollow');
    res.headers.set('Vary','Origin');
    res.headers.set('X-Content-Type-Options','nosniff');
    res.headers.set('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    res.headers.set('Referrer-Policy','no-referrer');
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

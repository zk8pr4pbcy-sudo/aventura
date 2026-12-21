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
  let sent = false;
  let outcome = 'retry';
  if (row.attempts === 1) {
    const started = Date.now();
    outcome = 'network';
    try {
      const response = await fetch('https://formsubmit.co/ajax/'+env.INBOX,{
        // Workers compatibility 2026-04-01 rejects redirect:'error' before dispatch.
        // Manual redirects never forward customer data. Only a 2xx acknowledgement counts.
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(25000),
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({...data,_replyto:data.email,_subject:'Aventura '+ref,
          _url:env.ORIGIN+'/contact.html',_template:'table'})
      });
      outcome = 'http_' + response.status;
      if (response.ok) {
        outcome = 'invalid_response';
        const result = await response.json();
        sent = result?.success === true || result?.success === 'true';
        if (sent) outcome = 'accepted';
        else if (result?.success === false || result?.success === 'false') outcome = 'rejected';
      }
    } catch (error) {
      if (['TimeoutError','AbortError'].includes(error?.name)) outcome = 'timeout';
      else if (error?.name !== 'SyntaxError') outcome = 'network';
    }
    // A timeout is ambiguous. Never replay the primary request automatically.
    console.info('intake_formsubmit', outcome, Date.now() - started);
  }
  if (!sent) {
    let receipt;
    try {
      receipt = await env.EMAIL.send({from:env.FROM,to:env.INBOX,replyTo:data.email,subject:'Aventura '+ref,
        text:Object.entries(data).map(([k,v])=>k+' — '+v).join('\n')});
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
  await finish(env,ref,row.attempts,sent?'accepted_formsubmit':'accepted_backup_after_'+outcome);
}

async function accept(req,env,ctx) {
  const u = new URL(req.url);
  if (u.pathname !== path || req.method !== 'POST') return reply(404);
  if (!env.ORIGIN || req.headers.get('Origin') !== env.ORIGIN || u.origin !== env.ORIGIN) return reply(403);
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
  if (!input || input._honey || input.privacy_consent!=='yes' || input.submissionChannel!=='email') return reply(400);
  const data=Object.fromEntries(Object.entries(input).filter(([key,val])=>
    /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key) && typeof val==='string' && val.trim()));
  const ref=data.request_reference;
  if (!/^AVE-\d{8}-[A-Z0-9]{4,32}$/.test(ref||'') || !data.name ||
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email||'') ||
      !['ar','en','es'].includes(data.request_language) || !data.request_summary?.includes(ref)) return reply(400);
  const payload=JSON.stringify(data);
  const identity=JSON.stringify(Object.keys(data).sort().filter(k=>k!=='privacy_consent_at').map(k=>[k,data[k]]));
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

async function isolatedCheck(env,t) {
  if (t < 1797864600 || t >= 1797865550 || env.ORIGIN !== 'https://pilot.example.invalid' ||
      env.INBOX !== 'contact@aventuraksa.com') return;
  const ref='AVE-20261221-FS1750';
  const claim=await env.DB.prepare(
    "INSERT INTO requests(ref,fingerprint,state,due,expires,attempts) VALUES(?,'probe','checking',?,?,1) ON CONFLICT(ref) DO NOTHING RETURNING ref"
  ).bind(ref,t,t+86400).first();
  if (claim?.ref!==ref) return;
  const start=Date.now();
  let state='network';
  try {
    const res=await fetch('https://formsubmit.co/ajax/'+env.INBOX,{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(25000),
      headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({name:'ضيف تجريبي',email:'guest@example.com',
        message:'اختبار تقني عبر FormSubmit فقط. لا يوجد طلب فعلي ولا يلزم الرد. '+ref,
        _template:'table',_replyto:'guest@example.com',request_summary:'اختبار تقني فقط '+ref,request_reference:ref,request_language:'ar',_url:'https://aventuraksa.com/contact.html',
        _subject:'[TEST] Aventura FormSubmit '+ref})
    });
    state='http_'+res.status;
    if(res.headers.get('content-type')?.includes('application/json')){
      const body=await res.json();
      if(res.ok && [true,'true'].includes(body?.success)) state+='_accepted';
      else if(/activat|confirm your email/i.test(body?.message||'')) state+='_activation';
      else if(/captcha/i.test(body?.message||'')) state+='_captcha';
      else if(/spam|blocked/i.test(body?.message||'')) state+='_filtered';
      else if(/origin|referer|url/i.test(body?.message||'')) state+='_origin';
      else state+='_unconfirmed';
    }
  } catch(e) {
    if(e?.name==='TypeError') state='network_type';
    if(['TimeoutError','AbortError'].includes(e?.name)) state='timeout';
  }
  await execute(env,"UPDATE requests SET state=? WHERE ref=? AND state='checking'",state+'_'+(Date.now()-start)+'ms',ref);
}


export default {
  async fetch(req,env,ctx) {
    try { return await accept(req,env,ctx); } catch { return reply(503); }
  },
  async scheduled(event,env) {
    const t=now();
    await isolatedCheck(env,t);
    const stale=await env.DB.prepare("SELECT ref FROM requests WHERE state='queued' AND expires<=?").bind(t).all();
    for (const row of stale.results) console.error('intake_expired',row.ref);
    await execute(env,'DELETE FROM requests WHERE expires<=?',t);
    const batch=await env.DB.prepare("SELECT ref FROM requests WHERE state='queued' AND due<=? ORDER BY due LIMIT 10").bind(t).all();
    await Promise.all(batch.results.map(row=>deliver(env,row.ref)));
  }
};

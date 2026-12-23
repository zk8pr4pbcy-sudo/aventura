import assert from 'node:assert/strict';
import {fixture} from './intake-fixture.mjs';
const ref='AVE-20261220-DEMO';
const data={name:'Guest',email:'guest@example.com',request_reference:ref,request_language:'ar',
  request_summary:'جدة '+ref,privacy_consent:'yes',submissionChannel:'email',_cc:'attacker@example.invalid'};
const original=globalThis.fetch;
try {
  let calls=0;
  globalThis.fetch=async()=>{calls++;throw Error('unexpected network')};
  for (const offline of [true,false]) {
    const f=fixture();
    const send=f.env.EMAIL.send;
    if(offline) f.env.EMAIL.send=async()=>{throw Error('offline')};
    const receipts=await Promise.all([f.post(data),f.post({...data,privacy_consent_at:'later'})]);
    for(const receipt of receipts) {assert.equal(receipt.status,202);assert.equal((await receipt.json()).reference,ref);}
    await f.flush();
    assert.equal((await f.post({...data,name:'changed'})).status,409);
    if(offline){
      assert.equal(f.messages.length,0);
      assert.ok(f.db.prepare('SELECT payload FROM requests').get().payload);
      f.db.exec('UPDATE requests SET due=0');
      f.env.EMAIL.send=send;
      await Promise.all([f.cron(),f.cron()]);
    }
    assert.equal(f.messages.length,1);
    assert.equal(f.messages[0].replyTo,data.email);
    assert.equal(f.messages[0].to,f.env.INBOX);
    assert.ok(f.messages[0].text.includes(data.request_summary));
    assert.equal(f.db.prepare('SELECT state FROM requests').get().state,'accepted_cloudflare');
    assert.equal(calls,0);
    assert.equal(f.db.prepare('SELECT payload FROM requests').get().payload,null);
    f.db.exec('UPDATE requests SET expires=0');await f.cron();
    assert.equal(f.db.prepare('SELECT count(*) n FROM requests').get().n,0);
    console.log(offline?'retry':'direct','passed');
  }
  for(const failure of ['suppressedRecipients','permanentBounces','exception']){
    const blocked=fixture();
    let attempts=0;
    globalThis.fetch=async()=>new Response('',{status:500});
    blocked.env.EMAIL.send=async()=>{
      attempts++;
      if(failure==='exception') throw Object.assign(Error(),{code:'E_RECIPIENT_SUPPRESSED'});
      return {[failure]:['example']};
    };
    await blocked.post(data);await blocked.flush();
    blocked.db.exec('UPDATE requests SET due=0');
    await blocked.cron();
    assert.equal(attempts,1);
    const row=blocked.db.prepare('SELECT state,payload FROM requests').get();
    assert.equal(row.state,'blocked_after_cloudflare');
    assert.ok(row.payload);
    blocked.db.exec('UPDATE requests SET expires=0');await blocked.cron();
    assert.equal(blocked.db.prepare('SELECT count(*) n FROM requests').get().n,0);
  }
  const f=fixture();
  assert.equal((await f.post(data,'https://other.invalid')).status,403);
  for(const d of [{privacy_consent:'no'},{_honey:'spam'},{email:'invalid'},{request_reference:'x'}])
    assert.equal((await f.post({...data,...d})).status,400);
  assert.equal((await f.post({...data,name:'a'.repeat(35000)})).status,413);
  f.env.LIMIT.limit=async()=>({success:false});assert.equal((await f.post(data)).status,429);
  f.env.DB=null;assert.equal((await f.post(data)).status,503);
  console.log('rejection checks passed');
} finally { globalThis.fetch=original; }
for(const form_kind of ['picks','event','fragrance','partner','contact']){
  const f=fixture();
  const input={...data,form_kind,name:'<Guest>',phone:'٠٥٥١٢٣٤٥٦٧',email:form_kind==='contact'?data.email:'',
    interest_consent:'yes',fragrance:'Test',event_title:'Test',attendance_date:'2027-01-15',guests:'2',
    consent:'yes',partnerType:'org',category:'tour',country:'SA',city:'Jeddah',message:'Details',
    request_summary:'طلب\nرقم: '+ref+'\nاسم: <Guest>\nجوال: ٠٥٥١٢٣٤٥٦٧\nتفاصيل: <script>'};
  assert.equal((await f.post(input)).status,202);await f.flush();
  const [msg]=f.messages;
  assert.equal(msg.html.split('&lt;Guest&gt;').length,2);
  assert.ok(msg.html.includes('https://wa.me/966551234567')&&msg.html.includes('tel:+966551234567'));
  assert.equal(msg.html.includes('mailto:'),form_kind==='contact');
  assert.ok(!/request_summary|<script>|privacy_consent_at/.test(msg.html));
  assert.equal((await f.post({...input,email:'bad\r\nBcc:x@example.com'})).status,400);
  console.log(form_kind,'passed');
}

{
  const f=fixture();
  f.env.TURNSTILE_REQUIRED='true';
  assert.equal((await f.post(data)).status,503);
  f.env.TURNSTILE_SECRET='mock-only';
  assert.equal((await f.post(data)).status,403);
  const input={...data,verification:'mock-token'};
  const good={success:true,action:'intake',hostname:'pilot.test'};
  const original=globalThis.fetch;
  try {
    for(const result of [{...good,success:false},{...good,hostname:'wrong.invalid'},{...good,action:'wrong'}]) {
      globalThis.fetch=async()=>Response.json(result);
      assert.equal((await f.post(input)).status,403);
    }
    globalThis.fetch=async()=>{throw Error('offline')};
    assert.equal((await f.post(input)).status,503);
    assert.equal(f.db.prepare('SELECT COUNT(*) n FROM requests').get().n,0);
    globalThis.fetch=async()=>Response.json(good);
    const receipt=await f.post(input);
    assert.equal(receipt.status,202);
    assert.equal(receipt.headers.get('X-Content-Type-Options'),'nosniff');
    await f.flush();
    assert.equal(f.messages.length,1);
    assert.ok(!JSON.stringify(f.messages).includes('mock-token'));
  } finally { globalThis.fetch=original; }
  console.log('Turnstile verification checks passed');
}

{
  const f=fixture();
  const denied=await f.post(data,'https://other.invalid');
  assert.equal(denied.status,403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'),null);
  for (const invalid of [{phone:'123\n456'},{email:['guest@example.com']}]) {
    assert.equal((await f.post({...data,...invalid})).status,400);
  }
  f.env.LIMIT.limit=async()=>({success:false});
  const limited=await f.post(data);
  assert.equal(limited.status,429);
  assert.equal(limited.headers.get('Cache-Control'),'no-store');
  assert.equal(limited.headers.get('X-Frame-Options'),'DENY');
  assert.equal(limited.headers.get('Access-Control-Allow-Origin'),f.env.ORIGIN);
  await f.flush();
  assert.equal(f.messages.length,0);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM requests').get().n,0);
  console.log('Origin, contact fields, rate limits and no-write checks passed');
}

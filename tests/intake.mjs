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
    interest_consent:'yes',fragrance:'Test',event_title:'Test',attendance_date:'2099-01-15',guests:'2',
    consent:'yes',partnerType:'org',category:'tour',country:'SA',city:'Jeddah',message:'Details',
    request_summary:'طلب\nرقم: '+ref+'\nاسم: <Guest>\nجوال: ٠٥٥١٢٣٤٥٦٧\nتفاصيل: <script>'};
  assert.equal((await f.post(input)).status,202);await f.flush();
  const spam=fixture();
  assert.equal((await spam.post({...input,_honey:'filled'})).status,400);
  await spam.flush();
  assert.equal(spam.messages.length,0);
  assert.equal(spam.db.prepare('SELECT count(*) n FROM requests').get().n,0);
  const [msg]=f.messages;
  assert.equal(msg.html.split('&lt;Guest&gt;').length,2);
  assert.ok(msg.html.includes('https://wa.me/966551234567')&&msg.html.includes('tel:+966551234567'));
  assert.equal(msg.html.includes('mailto:'),form_kind==='contact');
  assert.ok(!/request_summary|<script>|privacy_consent_at/.test(msg.html));
  assert.equal((await f.post({...input,email:'bad\r\nBcc:x@example.com'})).status,400);
  console.log(form_kind,'passed');
}

{
  const {default: intake} = await import('../scripts/intake/worker.mjs');
  const f=fixture(), tasks=[];
  f.env.ORIGIN='https://aventuraksa.com';
  const call=(host,method,origin=f.env.ORIGIN)=>intake.fetch(new Request(host+'/api/requests',{
    method,headers:{Origin:origin,'Content-Type':'application/json'},
    body:method==='POST'?JSON.stringify(data):undefined
  }),f.env,{waitUntil:p=>tasks.push(p)});
  const api='https://api.aventuraksa.com';
  for(const host of [api,'https://aventura-intake-pilot.zk8pr4pbcy.workers.dev',f.env.ORIGIN]){
    assert.equal((await call(host,'GET')).status,200);
    assert.equal((await call(host,'OPTIONS')).status,204);
    assert.equal((await call(host,'POST')).status,202);
  }
  assert.equal((await call(api,'POST','https://other.invalid')).status,403);
  assert.equal((await call('https://other.invalid','POST')).status,403);
  await Promise.all(tasks);
  assert.equal(f.messages.length,1);
  console.log('Intake domains and deduplication passed');
}

{
  const f=fixture();
  for(const bad of [null, [], {...data,form_kind:[]}, {...data,form_kind:' '},
    {...data,form_kind:'unknown'}, ...['\u200b\u200f','https://spam.invalid','www.example.com','A\r\nB','X'.repeat(201)].map(name=>({...data,name}))]){
    assert.equal((await f.post(bad)).status,400);
  }
  for(const form_kind of ['event','picks']){
    const entry={...data,form_kind,event_title:'Demo',phone:'0551234567',guests:'1',attendance_date:'2096-02-29'};
    for(const patch of [{guests:'0'},{guests:'501'},{guests:'2.5'},{guests:'1e2'},
      {attendance_date:'2027-02-29'},{attendance_date:'2027-13-01'},{attendance_date:'tomorrow'}]){
      assert.equal((await f.post({...entry,...patch})).status,400);
    }
    for(const guests of ['1','500']){
      const ok=fixture();
      assert.equal((await ok.post({...entry,guests,name:'أحمد العلي'})).status,202);
      await ok.flush();
      assert.equal(ok.messages.length,1);
    }
  }
  await f.flush();
  assert.equal(f.messages.length,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM requests').get().n,0);
  for(const name of ["María O’Neill",'محمد علي','Anne-Marie']){
    const ok=fixture();
    assert.equal((await ok.post({...data,name,request_summary:data.request_summary+' https://example.com'})).status,202);
    await ok.flush();
    assert.equal(ok.messages.length,1);
  }
  console.log('Input validation and multilingual acceptance passed');
}

{
  const realNow=Date.now;
  try {
    for (const form_kind of ['event','picks']) {
      const f=fixture();
      const entry={...data,form_kind,event_title:'Demo',phone:'0551234567',guests:'2',attendance_date:'2026-12-31'};
      Date.now=()=>Date.parse('2026-12-31T20:59:59Z');
      assert.equal((await f.post(entry)).status,202);
      await f.flush();
      Date.now=()=>Date.parse('2026-12-31T21:00:00Z');
      assert.equal((await f.post(entry)).status,202);
      assert.equal((await f.post({...entry,guests:'3'})).status,409);
      const fresh={...entry,request_reference:'AVE-20270101-NEXT'};
      assert.equal((await f.post(fresh)).status,400);
      await f.flush();
      assert.equal(f.messages.length,1);
      assert.equal(f.db.prepare('SELECT count(*) n FROM requests').get().n,1);
      assert.equal((await f.post({...fresh,attendance_date:'2027-01-01'})).status,202);
      await f.flush();
      assert.equal(f.messages.length,2);
    }
  } finally { Date.now=realNow; }
  console.log('Riyadh midnight and receipt retries passed');
}

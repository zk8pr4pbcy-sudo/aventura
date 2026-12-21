import assert from 'node:assert/strict';
import {fixture} from './intake-fixture.mjs';
const ref='AVE-20261220-DEMO';
const data={name:'Guest',email:'guest@example.com',request_reference:ref,request_language:'ar',
  request_summary:'جدة '+ref,privacy_consent:'yes',submissionChannel:'email',_cc:'attacker@example.invalid'};
const original=globalThis.fetch;
const info=console.info, timeout=AbortSignal.timeout;
let deadline;
AbortSignal.timeout=ms=>{ deadline=ms; return timeout(ms); };
try {
  for(const [mode,expected] of Object.entries({
    ok:'accepted',slow:'accepted',500:'http_500',307:'http_307',429:'http_429',timeout:'timeout',
    invalid:'invalid_response',rejected:'rejected',offline:'http_500',network:'network'
  })){
    const logs=[];
    console.info=(...args)=>logs.push(args);
    deadline=0;
    const f=fixture();
    let calls=0, redirectMode;
    globalThis.fetch=async(url,init)=>{
      calls++;
      redirectMode=init.redirect;
      if(mode==='307') return Response.redirect('https://example.invalid/other',307);
      assert.equal(JSON.parse(init.body)._cc,undefined);
      if(mode==='slow') {
        // Simulate a provider that needs 20s before confirming acceptance.
        if(deadline<20000) throw new DOMException('Timed out','TimeoutError');
        return Response.json({success:'true'});
      }
      if(mode==='network') throw new TypeError(data.email);
      if(mode==='429') return new Response('',{status:429});
      if(mode==='timeout') throw new DOMException('Timed out','TimeoutError');
      if(mode==='invalid') return new Response('not JSON');
      if(mode==='ok'||mode==='rejected') return Response.json({success:mode==='ok'});
      return new Response('',{status:500});
    };
    const send=f.env.EMAIL.send;
    if(mode==='offline') f.env.EMAIL.send=async()=>{throw Error('offline')};
    const receipts=await Promise.all([f.post(data),f.post({...data,privacy_consent_at:'later'})]);
    for(const receipt of receipts) {assert.equal(receipt.status,202);assert.equal((await receipt.json()).reference,ref);}
    await f.flush();
    assert.equal(redirectMode,'manual');
    assert.equal(deadline,25000);
    assert.equal(logs.length,1);
    assert.deepEqual(logs[0].slice(0,2),['intake_formsubmit',expected]);
    assert.equal(logs[0].length,3);
    assert.equal(typeof logs[0][2],'number');
    assert.equal(calls,1);
    assert.equal((await f.post({...data,name:'changed'})).status,409);
    if(mode==='offline'){
      assert.equal(f.messages.length,0);
      assert.ok(f.db.prepare('SELECT payload FROM requests').get().payload);
      f.db.exec('UPDATE requests SET due=0');
      f.env.EMAIL.send=send;
      await Promise.all([f.cron(),f.cron()]);
      assert.equal(calls,1);
    }
    assert.equal(f.messages.length,expected==='accepted'?0:1);
    assert.equal(f.db.prepare('SELECT state FROM requests').get().state,
      expected==='accepted'?'accepted_formsubmit':'accepted_backup_after_'+(mode==='offline'?'retry':expected));
    if(f.messages.length) {
      assert.equal(f.messages[0].to,f.env.INBOX);
      assert.ok(f.messages[0].text.includes(data.request_summary));
      assert.ok(!f.messages[0].text.includes('attacker'));
    }
    assert.equal(f.db.prepare('SELECT payload FROM requests').get().payload,null);
    f.db.exec('UPDATE requests SET expires=0');await f.cron();
    assert.equal(f.db.prepare('SELECT count(*) n FROM requests').get().n,0);
    console.log(mode,'passed');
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
    assert.equal(row.state,'blocked_after_http_500');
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
} finally { globalThis.fetch=original; console.info=info; AbortSignal.timeout=timeout; }

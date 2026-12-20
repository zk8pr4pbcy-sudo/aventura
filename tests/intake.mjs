import assert from 'node:assert/strict';
import {fixture} from './intake-fixture.mjs';
const ref='AVE-20261220-DEMO';
const data={name:'Guest',email:'guest@example.com',request_reference:ref,request_language:'ar',
  request_summary:'جدة '+ref,privacy_consent:'yes',submissionChannel:'email',_cc:'attacker@example.invalid'};
const original=globalThis.fetch;
try {
  for(const mode of ['ok','500','timeout','invalid','rejected','offline']){
    const f=fixture();
    let calls=0;
    globalThis.fetch=async(url,init)=>{
      calls++;
      assert.equal(JSON.parse(init.body)._cc,undefined);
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
    assert.equal(f.messages.length,mode==='ok'?0:1);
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
  const f=fixture();
  assert.equal((await f.post(data,'https://other.invalid')).status,403);
  for(const d of [{privacy_consent:'no'},{_honey:'spam'},{email:'invalid'},{request_reference:'x'}])
    assert.equal((await f.post({...data,...d})).status,400);
  assert.equal((await f.post({...data,name:'a'.repeat(35000)})).status,413);
  f.env.LIMIT.limit=async()=>({success:false});assert.equal((await f.post(data)).status,429);
  f.env.DB=null;assert.equal((await f.post(data)).status,503);
  console.log('rejection checks passed');
} finally { globalThis.fetch=original; }

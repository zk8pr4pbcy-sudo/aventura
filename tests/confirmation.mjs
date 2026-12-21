import assert from 'node:assert/strict';
import {fixture} from './intake-fixture.mjs';
import {confirmation} from '../scripts/intake/confirmation.mjs';
const ref='AVE-20261221-DEMO';
const data={name:'وسيم',email:'guest@example.com',request_reference:ref,request_language:'ar',request_summary:'جدة '+ref,privacy_consent:'yes',submissionChannel:'email',type:'historic-jeddah',date:'2027-01-15',time:'17:00',guests:'2',phone:'+12025550148',consent:'yes',partnerType:'org',category:'tour',country:'SA',city:'Jeddah',message:'private',interest_consent:'yes',fragrance:'Roshan',fragrance_id:'roshan',event_title:'event',attendance_date:'2027-01-15'};
function setup(){
 const f=fixture(); f.env.CUSTOMER_RECEIPTS='enabled';return f;
}
for(const request_language of ['ar','en','es'])for(const form_kind of ['contact','event','picks','partner','fragrance']){
 const f=setup(),d={...data,request_language,form_kind};
 await Promise.all([f.post(d),f.post(d)]);await f.flush();await f.cron();
 assert.equal(f.messages.length,2);
 const [team,m]=f.messages;
 assert.equal(team.to,f.env.INBOX);assert.equal(m.to,d.email);assert.equal(m.replyTo,f.env.INBOX);
 assert.ok(m.html.includes('lang="'+request_language+'"')&&m.text.includes(ref)&&m.html.includes('wa.me/966555884854'));
 assert.ok(!m.html.includes(d.phone)&&!m.html.includes(d.message));
 assert.equal(m.html.includes('2027'),!['fragrance','partner'].includes(form_kind));
 assert.equal(f.db.prepare('SELECT status FROM customer_receipts').get().status,'accepted');
 f.db.exec('UPDATE customer_receipts SET created=0');await f.cron();assert.equal(f.db.prepare('SELECT count(*) n FROM customer_receipts').get().n,0);
}
const bad=confirmation({...data,name:'<img/onerror=x>',type:'constructor',date:'https://test.invalid',guests:'<b>'});
assert.doesNotMatch(bad.html,/onerror|test.invalid|<b>|function Object/);
for(const fail of ['missing','exception','blocked','internal','off']){
 const f=setup();let attempts=0;
 const send=f.env.EMAIL.send;
 f.env.EMAIL.send=async m=>{
  if(m.to===f.env.INBOX)return send(m);
  attempts++;
  if(fail==='exception')throw Error();
  return {suppressedRecipients:[m.to]};
 };
 if(fail==='off')delete f.env.CUSTOMER_RECEIPTS;
 await f.post({...data,form_kind:'event',email:fail==='missing'?'':fail==='internal'?f.env.INBOX:data.email});
 await f.flush();await f.cron();
 assert.equal(f.messages.length,1);assert.equal(attempts,['blocked','exception'].includes(fail)?1:0);
 assert.equal(f.db.prepare('SELECT state FROM requests').get().state,'accepted_cloudflare');
}
const f=setup();
for(let i=0;i<4;i++)await f.post({...data,form_kind:'event',request_reference:ref+i});
await f.flush();assert.equal(f.messages.filter(m=>m.to===data.email).length,3);
console.log('15 localized receipts, isolation, deduplication, retention, safety and throttling passed');

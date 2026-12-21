import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('assets/js/contact-submission.js', 'utf8');
function transport(fetch) {
  let expire;
  let timeoutMs;
  let cleared = false;
  const window = {
    fetch, AbortController,
    setTimeout(callback, ms) { expire = callback; timeoutMs = ms; return 1; },
    clearTimeout() { cleared = true; }
  };
  vm.runInNewContext(source, { window });
  return { api:window.AVENTURA_CONTACT_SUBMISSION, expire:() => expire(),
    timeout:() => timeoutMs, cleared:() => cleared };
}
const validPayload = new URLSearchParams({
  name: 'Test Guest', email: 'guest@example.com',
  request_reference: 'AVE-20261215-ABCD',
  request_summary: 'Test request details — AVE-20261215-ABCD'
});
for (const status of [429, 500, 522]) {
  let parsed = false;
  const item = transport(async () => ({ok:false, status, json:async () => { parsed = true; return {}; }}));
  await assert.rejects(item.api.sendEmail(validPayload), error => error.code === 'EMAIL_SERVICE_UNAVAILABLE' && error.status === status);
  assert.equal(parsed, false, 'outage responses need not be JSON');
  assert.equal(item.cleared(), true);
}
for (const body of [{success:false}, {success:'false'}]) {
  const item = transport(async () => ({ok:true, status:200, json:async () => body}));
  await assert.rejects(item.api.sendEmail(validPayload), error => error.code === 'EMAIL_REJECTED');
}
for (const body of [{}, {message:'not accepted'}, null]) {
  const item = transport(async () => ({ok:true, status:200, json:async () => body}));
  await assert.rejects(item.api.sendEmail(validPayload), error => error.code === 'EMAIL_INVALID_RESPONSE');
}
const html = transport(async () => ({ok:true, status:200, json:async () => { throw new SyntaxError('HTML'); }}));
await assert.rejects(html.api.sendEmail(validPayload), error => error.code === 'EMAIL_INVALID_RESPONSE');
for (const success of [true, 'true']) {
  const item = transport(async () => ({ok:true, status:202, json:async () => ({success,state:'accepted',reference:validPayload.get('request_reference')})}));
  assert.equal((await item.api.sendEmail(validPayload)).success, success);
  assert.equal(item.cleared(), true);
}
const mismatch=transport(async()=>({ok:true,status:202,json:async()=>({success:true,state:'accepted',reference:'wrong'})}));
await assert.rejects(mismatch.api.sendEmail(validPayload),error=>error.code==='EMAIL_INVALID_RESPONSE');
const network = transport(async () => { throw new TypeError('Failed to fetch'); });
await assert.rejects(network.api.sendEmail(validPayload), error => error.code === 'EMAIL_NETWORK');
let signal;
const timeout = transport((url, options) => { signal = options.signal; return new Promise(() => {}); });
const pending = timeout.api.sendEmail(validPayload);
assert.equal(timeout.timeout(), 25000);
timeout.expire();
await assert.rejects(pending, error => error.code === 'EMAIL_TIMEOUT');
assert.equal(signal.aborted, true);
assert.equal(timeout.cleared(), true);
const invalid = transport(async () => { throw new Error('Must not send'); });
await assert.rejects(invalid.api.sendEmail(new URLSearchParams({name:'Test Guest'})), error => error.code === 'EMAIL_INVALID_PAYLOAD');
console.log('Email delivery error, false-success, payload and timeout tests passed.');

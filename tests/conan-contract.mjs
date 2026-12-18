// No network, tokens or real visitor data. Run both production entrypoints with fake APIs.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : ['2026-12-18T12:25:00Z'])); }
  static now() {return new Clock().getTime()}
}
async function run(hourly, mode) {
  const writes=[], errors=[];
  const env={GITHUB_REPOSITORY:'example/demo',GITHUB_TOKEN:'fixture',GA4_PROPERTY_ID:'1',
    GA4_ACCESS_TOKEN:'fixture',CONAN_DRY_RUN:String(mode==='dry')};
  const fetch=async (url,opts={})=>{
    const body=JSON.parse(opts.body || '{}');
    if(url.startsWith('https://api.github.com/')) {
      if(opts.method) writes.push(body);
      return {ok:true,json:async()=>mode==='repeat'?[{title:'[Conan Visit][2026121814] زيارات موقع أفنتورا'}]:[]};
    }
    assert.match(url,/^https:\/\/analyticsdata\.googleapis\.com\//);
    const dim=body.dimensions[0]?.name;
    const data={metadata:{timeZone:mode==='zone'?'UTC':'Asia/Riyadh'},metricHeaders:body.metrics};
    const values=hourly?['2026121814','TestCityCountry','SecretCity','Referral','chatgpt.com / referral']:['20261217'];
    const metrics=body.metrics.map(({name})=>({value:name==='eventCount'?'0':mode==='mismatch' && body.dimensions.length===1?'2':'1'}));
    data.rows=[{dimensionValues:values.slice(0,body.dimensions.length).map(value=>({value})),metricValues:metrics}];
    data.rowCount=mode==='partial'?2:1;
    if(mode==='restricted')data.metadata.subjectToThresholding=true;
    if(mode==='missing')delete data.metricHeaders;
    return {ok:true,json:async()=>data};
  };
  const script=readFileSync('scripts/conan-'+(hourly?'hourly-visits':'ga4-report')+'.mjs','utf8');
  const proc={env};
  await vm.runInNewContext(script.replace("const { appendFileSync } = await import('node:fs');",""),
    {Date:Clock,fetch,process:proc,console:{log(){},warn(){},error:m=>errors.push(m)}});
  return {writes,errors};
}
for(const hourly of [true,false]){
  for(const mode of ['partial','restricted','missing','mismatch',...(hourly?[]:['zone'])]){
    const result=await run(hourly,mode);
    assert.equal(result.errors.length,1,mode);
    assert.ok(result.writes.every(w=>w.title.includes('report-mismatch')));
  }
  const dry=await run(hourly,'dry');
  assert.equal(dry.errors.length+dry.writes.length,0);
  const ok=await run(hourly,'ok');
  assert.deepEqual(ok.errors,[]);
  assert.equal(ok.writes.length,1);
  if(hourly){
    assert.match(ok.writes[0].body,/chatgpt.com \/ referral/);
    assert.doesNotMatch(ok.writes[0].body,/SecretCity/);
    assert.equal((await run(true,'repeat')).writes.length,0);
  }
}
console.log('Conan offline fixtures passed');

import {chromium} from 'playwright';
import {readdirSync} from 'node:fs';
const base=process.env.AVENTURA_TEST_BASE_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true});
const paths=readdirSync('.').filter(x=>x.endsWith('.html')&&x!=='404.html').concat(['event-request/','jeddah-picks/','jeddah-picks/request/']);
const issues=[];
try {
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.route('https://**',r=>r.abort());
  page.on('pageerror',e=>issues.push([width,page.url(),e.message]));
  page.on('response',r=>{if(r.status()>=400)issues.push([width,r.url(),r.status()])});
  for(const lang of ['ar','en','es'])for(const path of paths){
    await page.goto(base+'/'+path+'?lang='+lang);
    const state=await page.evaluate(async ()=>{
      await document.fonts.ready;
      const doc=document.documentElement;
      return [doc.lang,doc.dir,doc.scrollWidth-innerWidth,!!document.title];
    });
    if(state[0]!==lang || state[1] !== (lang==='ar'?'rtl':'ltr') || state[2]>1 || !state[3]) issues.push([width,path,lang,state]);
  }
  await page.close();
 }
} finally {await browser.close()}
console.log('Cases',paths.length*6,'issues',issues);
if(issues.length)process.exitCode=1;

import { chromium } from 'playwright';

const baseUrl = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
let failures = 0;
const formSubmitUrl = 'https://formsubmit.co/ajax/' + ['contact', '@', 'aventuraksa', '.com'].join('');

function check(condition, message) {
  if (condition) console.log(`✓ ${message}`);
  else {
    failures += 1;
    console.error(`✗ ${message}`);
  }
}

function saudiDateOffset(days) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const date = new Date(`${values.year}-${values.month}-${values.day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function isRootPageHref(href, pageName) {
  return new RegExp(`^/${pageName.replace('.', '\\.')}(?:[?#]|$)`).test(href || '');
}

const startDate = saudiDateOffset(2);
const endDate = saudiDateOffset(4);
const fixture = {
  version: 'test',
  windowDays: 10,
  ui: { ar: {}, en: {}, es: {} },
  events: [
    {
      id: 'fixture-event',
      active: true,
      priority: 1,
      startDate,
      endDate,
      title: { ar: 'فعالية اختبار', en: 'Test Event', es: 'Evento de prueba' },
      category: { ar: 'أعمال', en: 'Business', es: 'Negocios' },
      location: { ar: 'جدة سوبر دوم', en: 'Jeddah Superdome', es: 'Jeddah Superdome' },
      aventuraPlan: {
        ar: 'تنقل خاص وعشاء بعد الفعالية.',
        en: 'Private transport and dinner after the event.',
        es: 'Transporte privado y cena después del evento.'
      },
      image: 'assets/images/event-corporate.webp',
      imageAlt: { ar: 'فعالية أعمال', en: 'Business event', es: 'Evento de negocios' },
      sourceUrl: 'https://example.com/event'
    }
  ]
};

import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
  for (const [path,formSelector,buttonSelector,successSelector] of [
    ['event-request/','[data-event-request-form]','[data-event-submit]','[data-event-success]'],
    ['jeddah-picks/request/','[data-jpr-form]','[data-jpr-submit]','[data-jpr-success]'],
    ['experience-historic-jeddah.html','[data-fragrance-form]','[data-fragrance-submit]',null]
  ]) {
    const page=await browser.newPage();
    page.setDefaultTimeout(7000);
    const logs=[];
    page.on('pageerror',e=>logs.push(e.message));
    await page.route('https://**',r=>r.abort());
    await page.route('**/data/curated-events.json',r=>r.fulfill({json:fixture}));
    const responses=['{}','<html>challenge</html>','{"success":"false"}','{"success":false}','error','abort','{"success":"true"}'];
    const refs=[];
    await page.route(formSubmitUrl,async route=>{
      const raw=route.request().postDataBuffer().toString();
      assert.ok(!raw.includes('PRIVATE_MARKER'));
      const matches=raw.match(/AVK-[A-F0-9]{12}/g)||[];
      assert.equal(matches.length,2);
      assert.equal(matches[0],matches[1]);
      refs.push(matches[0]);
      const body=responses[refs.length-1];
      if(body==='abort')return route.abort();
      await route.fulfill({status:body==='error'?503:200,body:body==='error'?'{"success":true}':body,contentType:'application/json'});
    });
    await page.goto(baseUrl+'/'+path+'?event=fixture-event&lang=en&extra=PRIVATE_MARKER');
    if(!successSelector)await page.locator('[data-fragrance-interest]').first().evaluate(el=>el.click());
    const form=page.locator(formSelector);
    await form.waitFor({state:'visible'});
    await form.locator('[name="name"]').fill('Test Guest');
    if(successSelector){
      await form.locator('[name="phone"]').fill('+12025550186');
      await form.locator('[name="guests"],#eventRequestGuests').first().fill('2');
      const date=form.locator('.jpr-date-select');
      if(await date.count())await date.selectOption({index:1});
      await form.locator('[data-event-services] input,[data-jpr-services] input').first().check({force:true});
    }else await form.locator('[name="contact"]').fill('guest@example.com');
    await form.locator('[name="privacy_consent"],[name="interest_consent"]').check({force:true});
    const btn=page.locator(buttonSelector);
    for(let i=0;i<responses.length;i++){
      await btn.evaluate(el=>{el.click();el.form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))});
      await page.waitForFunction(n=>document.querySelector(n).disabled===false||document.querySelector(n).form.hidden,buttonSelector);
      assert.equal(refs.length,i+1);
      if(i<responses.length-1){
        assert.equal(await form.locator('[name="name"]').inputValue(),'Test Guest');
        assert.ok(await form.isVisible());
        assert.ok((await form.innerText()).includes(refs[0]));
      }
    }
    assert.equal(new Set(refs).size,1);
    assert.ok((await page.locator(successSelector||'[data-fragrance-status]').innerText()).includes(refs[0]));
    assert.deepEqual(logs,[]);
    console.log(path,'passed',refs.length,'provider cases');
    await page.close();
  }
}finally{await browser.close()}

import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const lang of ['ar','en','es']){
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  await page.route('https://**',r=>r.abort());
  for(const [slug,limits] of [['sea',[6,8,23]],['historic-jeddah',[4,12,4,6]]]){
    await page.goto((process.env.AVENTURA_TEST_BASE_URL||'http://127.0.0.1:4173')+'/experience-'+slug+'.html?lang='+lang);
    await page.evaluate(()=>document.fonts.ready);
    const cards=await page.locator('.format-facts').evaluateAll(nodes=>nodes.map(el=>({
      label:el.innerText,expected:window.AVENTURA_I18N[document.documentElement.lang][el.dataset.i18n],
      fits:el.scrollWidth<=el.clientWidth+1 && el.clientHeight>0
    })));
    assert.equal(cards.length,limits.length);
    cards.forEach(({label,expected,fits},i)=>{
      assert.equal(label,expected);
      assert.ok(fits,label);
      assert.ok(label.includes(String(limits[i])),label);
    });
    console.log(lang,slug,'ok');
  }
  await page.close();
 }
} finally {await browser.close()}

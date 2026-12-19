import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const base=process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
try {
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.route('https://**',route=>route.abort());
  const issues=[];
  for (const lang of ['ar','en','es']) for (const name of ['index','contact','experience-sea']) {
    await page.goto(base+'/'+name+'.html?lang='+lang);
    await page.evaluate(()=>document.fonts.ready);
    const contact=page.locator('.whatsapp-float');
    const href=await contact.getAttribute('href');
    assert.match(href,/^https:\/\/wa\.me\/\d+/);
    for (const width of [320,360,375,390,430,680,681,1440,390]) {
      await page.setViewportSize({width,height:844});
      await page.waitForFunction(m=>!!document.querySelector('.header-actions .whatsapp-float')===m,width<=1280);
      // Wait for media styles to recalculate after changing the viewport.
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const ok=await contact.evaluate((link,w)=>{
        const rect=link.getBoundingClientRect();
        if(w>1280)return getComputedStyle(link).position==='fixed';
        const boxes=Array.from(document.querySelectorAll('.site-header .brand-logo,.site-header .lang-switch,.nav-toggle,.whatsapp-float')).map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
        return boxes.length===4 && boxes.every((box,i)=>box.left>=0 && box.right<=w && (!i || boxes[i-1].right<=box.left+.5))
          && rect.width>=44 && rect.height>=44 && rect.bottom<=document.querySelector('.site-header').getBoundingClientRect().bottom+1;
      },width);
      if(width===320) {
        const toggle=page.locator('.nav-toggle');
        assert.equal(await toggle.getAttribute('aria-label'),{ar:'القائمة الرئيسية',en:'Main menu',es:'Menú principal'}[lang]);
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'true');
        await page.keyboard.press('Escape');
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      }
      if(!ok) issues.push([name,lang,width]);
      assert.equal(await contact.getAttribute('href'),href);
    }
  }
  assert.deepEqual(issues,[]);
  console.log('81 contact layout checks passed');
} finally {await browser.close()}

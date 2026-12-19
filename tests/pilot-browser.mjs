import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({headless:true});
try {
  for (const width of [390,1440]) for (const lang of ['ar','en','es']) {
    const page = await browser.newPage({viewport:{width,height:844}});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.route('https://**', route=>route.abort());
    await page.goto(base+'/?lang='+lang);
    await page.waitForTimeout(500);
    const layout = await page.evaluate(()=>({
      language:document.documentElement.lang,
      overflow:document.documentElement.scrollWidth-innerWidth,
      end:document.querySelector('.hero-actions').getBoundingClientRect().bottom,
      banner:document.querySelector('[data-aventura-banner-mode="notice"]').getBoundingClientRect().top,
      theme:document.querySelectorAll('link[href*="light-theme"]').length
    }));
    console.log(lang,width,layout);
    assert.equal(layout.language,lang);
    assert.equal(layout.theme,1);
    assert.ok(layout.overflow<=1 && layout.end<=layout.banner);
    await page.locator('.hero-audience a').last().click();
    await page.waitForURL(url=>url.pathname.endsWith("/contact.html"), {waitUntil:"domcontentloaded"});
    await page.waitForSelector('#type option[value="vip-hosting"]',{state:'attached'});
    assert.equal(await page.locator('#type').inputValue(),'vip-hosting');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}

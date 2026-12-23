import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true });
try {
  for (const lang of ['ar', 'en', 'es']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    async function open(item) {
      await page.goto(`${base}/contact.html?type=experience&request=${item}&lang=${lang}`);
      await page.locator('#dynamicRequestPanel').waitFor({ state: 'attached' });
    }
    async function continueStep() {
      await page.locator('[data-request-step]:not([hidden]) [data-request-next]').click();
    }
    async function summary() {
      return page.evaluate(() => {
        const form = document.querySelector('[data-contact-form]');
        const dictionary = window.AVENTURA_I18N[document.documentElement.lang];
        return window.AVENTURA_CONTACT_REQUEST_DATA.buildMessage({
          form, data: new FormData(form), requestId: 'TEST', name: 'QA',
          translate: key => dictionary[key] || key
        });
      });
    }
    for (const [item, max, duration] of [['golden-hour', 6, 1], ['bayadah-day', 8, 8], ['bayadah-grand', 23, 8]]) {
      await open(item);
      assert.equal(await page.locator('#guests').getAttribute('max'), String(max));
      assert.equal(await page.locator('#duration').isDisabled(), true);
      assert.equal(await page.locator('#duration').isVisible(), false);
      assert.equal(await page.locator('[name=requestDuration]').inputValue(), duration === 1
        ? ({ ar:'ساعة واحدة', en:'One hour', es:'Una hora' })[lang] : '8 ' + ({ ar:'ساعات', en:'hours', es:'horas' })[lang]);
      if (item === 'golden-hour') assert.equal(await page.locator('#time').isDisabled(), true);
      await page.locator('#date').fill('2027-01-20');
      await page.locator('#guests').fill(String(max + 1));
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      await page.locator('#guests').fill(String(max));
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '2');
      assert.equal(await page.locator('[name=seaJourney], [name=seaMood], [name="addons[]"][value=resort]').count(), 0);
      await page.locator('[name="addons[]"][value=transport]').check();
      const text = await summary();
      assert.ok(text.includes(await page.locator('[name=requestExperience]').inputValue()));
      assert.ok(text.includes(await page.locator('[name=requestDuration]').inputValue()));
      assert.ok(!/10000|10,000|١٠[٬,]?٠٠٠/.test(text));
      // Changing a language must retain additions, dates and guest count.
      const nextLang = lang === 'en' ? 'es' : 'en';
      await page.locator(`[data-language=${nextLang}]`).click();
      assert.equal(await page.locator('[name="addons[]"][value=transport]').isChecked(), true);
      assert.equal(await page.locator('#guests').inputValue(), String(max));
    }
    await open('historic-vip');
    await continueStep();
    assert.equal(await page.locator('[name="addons[]"][value=transport]').count(), 0);
    assert.ok((await summary()).includes(await page.locator('[name=requestTransport]').inputValue()));

    // Switching away must clear fixed fields and restore the general controls.
    await open('golden-hour');
    await page.locator('#type').selectOption('private-event');
    assert.equal(await page.locator('#duration').isDisabled(), false);
    assert.equal(await page.locator('#time').isDisabled(), false);
    assert.equal(await page.locator('#guests').getAttribute('max'), '10000');
    assert.equal(await page.locator('[name=requestDuration]').isDisabled(), true);
    assert.ok(!(await summary()).includes(({ ar:'الساعة الذهبية', en:'The Golden Hour', es:'La Hora Dorada' })[lang]));

    for (const [item, width, height] of [['sea',390,844], ['bayadah-day',390,844], ['sea',820,1180], ['bayadah-day',1440,900]]) {
      await page.setViewportSize({width, height});
      await open(item);
      if (item === 'sea') await page.locator('[name=seaJourney][value=seaBayadah]').check();
      await page.locator('#date').fill('2027-06-21');
      await page.locator('#time').fill('08:30');
      const swap = page.locator('#bayadahSwitch');
      const guests = page.locator('#guests');
      await guests.fill('8');
      assert.equal(await swap.isVisible(), false);
      assert.match(await page.locator('[data-experience-timing]').innerText(), /16:30/);
      await guests.fill('9');
      assert.equal(await swap.isVisible(), true);
      assert.ok(await swap.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().left >= -1 && el.getBoundingClientRect().right <= innerWidth + 1), lang + ' switch overflow at ' + width);
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      await swap.click();
      assert.equal(await page.locator('[name=requestExperienceId]').inputValue(), 'bayadah-grand');
      assert.equal(await page.locator('#time').inputValue(), '08:30');
      assert.equal(await page.locator('#date').inputValue(), '2027-06-21');
      assert.equal(await guests.getAttribute('max'), '23');
      await guests.fill('24');
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      await guests.fill('23');
      await page.locator('#time').fill('17:15');
      assert.match(await summary(), /01:15.*(اليوم التالي|next day|al día siguiente)/);
      await page.locator('#time').fill('');
      assert.equal(await page.locator('[name=requestReturn]').isDisabled(), true);
      await page.locator('#time').fill('09:15');
      await guests.fill('8');
      await swap.click();
      assert.equal(await page.locator('[name=requestExperienceId]').inputValue(), 'bayadah-day');
      await guests.fill('23');
      await swap.click();
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '2');
      assert.match(await summary(), /17:15/);
      assert.ok((await summary()).includes(await page.locator('[name=requestExperience]').inputValue()));
      await page.locator('[data-request-step="2"] [data-request-back]').click();
      await page.locator('#type').selectOption('historic-jeddah');
      assert.equal(await page.locator('[name=requestReturn]').isDisabled(), true);
      assert.equal(await swap.count(), 0);
    }
    await page.setViewportSize({width:390, height:844});
    for (const [width,height] of [[390,844],[820,1180],[1440,900]]) {
      await page.setViewportSize({width,height});
      // Selecting sunset through the general sea form applies the same product rules.
      await open('sea');
      await page.evaluate(() => document.fonts.ready);
      const overflow = () => page.evaluate(() => Math.max(0,document.documentElement.scrollWidth-innerWidth));
      const baseline = await overflow();
      console.log('Sea form initial overflow px', lang, width, baseline);
      assert.equal(await page.locator('#time').isVisible(), false);
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      await page.locator('[name=seaJourney][value=seaTour]').check();
      await page.locator('#time').fill('10:00');
      const hours = page.locator('#privateTour-hours');
      const minutes = page.locator('#privateTour-minutes');
      assert.equal(await hours.inputValue(), '1');
      assert.match(await summary(), /11:00/);
      for (const field of [hours, minutes]) {
        assert.ok(await field.evaluate(el => {
          const box = el.getBoundingClientRect();
          const parent = el.closest('.field').getBoundingClientRect();
          return box.width > 0 && box.left >= Math.max(0,parent.left)-1 && box.right <= Math.min(innerWidth,parent.right)+1;
        }), lang + ' duration layout ' + width);
      }
      assert.ok(await overflow() <= baseline, lang + ' private tour overflow ' + width);
      await hours.fill('0');
      await minutes.fill('59');
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      assert.equal(await page.locator('[name=requestReturn]').isDisabled(), true);
      await hours.fill('1');
      await minutes.fill('60');
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '1');
      await minutes.fill('0');
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '2');
      await page.locator('[data-request-step="2"] [data-request-back]').click();
      await minutes.fill('30');
      assert.match(await summary(), /11:30/);
      await page.locator('#time').fill('23:15');
      assert.match(await summary(), /00:45/);
      await continueStep();
      assert.equal(await page.locator('form').getAttribute('data-current-request-step'), '2');
      await page.locator('[data-request-step="2"] [data-request-back]').click();
      await page.locator('#time').fill('10:00');
      await page.locator('[name=seaJourney][value=seaSunset]').check();
      await page.locator('#date').fill('2027-01-20');
      const timing = page.locator('[data-experience-timing]');
      assert.ok(await timing.isVisible());
      assert.match(await timing.innerText(), /17:05.*18:05/);
      await page.locator('#date').fill('2027-06-21');
      assert.match(await timing.innerText(), /18:08.*19:08/);
      await page.locator("#guests").fill("2");
      await continueStep();
      assert.equal(await page.locator("form").getAttribute("data-current-request-step"), "2");
      assert.match(await summary(), /18:08.*19:08/);
      assert.ok(!(await summary()).includes('10:00'));
      await page.locator('[data-request-step="2"] [data-request-back]').click();
      await page.locator('#date').fill('');
      assert.equal(await page.locator('[name=requestDeparture]').isDisabled(), true);
      assert.equal(await page.locator('#time').inputValue(), '');
      assert.equal(await page.locator('#duration').inputValue(), '');
      assert.equal(await page.locator('#guests').getAttribute('max'), '6');
      assert.equal(await page.locator('[name=seaMood]').count(), 0);
      await page.locator('[name=seaJourney][value=seaTour]').check();
      assert.equal(await page.locator('#time').isDisabled(), false);
      assert.equal(await page.locator('#duration').isDisabled(), true);
      assert.equal(await hours.inputValue(), '1');
      assert.equal(await minutes.inputValue(), '0');
      await page.locator('#type').selectOption('historic-jeddah');
      assert.equal(await hours.count(), 0);
      assert.equal(await page.locator('#duration').isDisabled(), false);
      assert.equal(await page.locator('[name=requestDuration]').isDisabled(), true);
      assert.equal(errors.length, 0, errors.join('\n'));
      const after = await overflow();
      console.log('Historic form overflow px', lang, width, after);
      if (width === 390) assert.equal(after, 0);
      assert.ok(after <= baseline, lang + ' overflow after switching at ' + width);
    }
    await page.close();
    console.log(`Experience request checks passed: ${lang}`);
  }
} finally {
  await browser.close();
}

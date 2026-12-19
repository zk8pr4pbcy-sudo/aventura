import { chromium } from 'playwright';

const baseUrl = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
const formSubmitUrl = 'https://formsubmit.co/ajax/' + ['contact', '@', 'aventuraksa', '.com'].join('');
let failures = 0;

function check(condition, message) {
  if (condition) console.log(`✓ ${message}`);
  else {
    failures += 1;
    console.error(`✗ ${message}`);
  }
}

async function satisfyVisibleRequiredFields(scope) {
  const required = scope.locator('[required]');
  const count = await required.count();
  for (let index = 0; index < count; index += 1) {
    const field = required.nth(index);
    if (!(await field.isVisible()) || !(await field.isEnabled())) continue;
    if (await field.evaluate((element) => element.checkValidity())) continue;

    const tagName = await field.evaluate((element) => element.tagName);
    const type = String(await field.getAttribute('type') || '').toLowerCase();
    const name = await field.getAttribute('name');

    if (type === 'radio') {
      const candidate = scope.locator(`input[type="radio"][name="${name}"]:not([disabled])`).first();
      if (await candidate.count()) await candidate.check();
      continue;
    }
    if (type === 'checkbox') {
      await field.check();
      continue;
    }
    if (tagName === 'SELECT') {
      const value = await field.locator('option').evaluateAll((options) => {
        const option = options.find((item) => String(item.value || '').trim() && !item.disabled);
        return option ? option.value : '';
      });
      if (value) await field.selectOption(value);
      continue;
    }
    if (type === 'email') {
      await field.fill('guest@example.com');
      continue;
    }
    if (type === 'tel') {
      await field.fill('+966500000000');
      continue;
    }
    if (type === 'date' || type === 'datetime-local') {
      const min = await field.getAttribute('min');
      if (min) await field.fill(min);
      continue;
    }
    if (type === 'number') {
      await field.fill(String(await field.getAttribute('min') || '1'));
      continue;
    }
    await field.fill('Test Guest');
  }
}

async function reachFinalStep(page) {
  const type = page.locator('#type');
  const requestType = await type.locator('option').evaluateAll((options) => {
    const option = options.find((item) => String(item.value || '').trim() && !item.disabled);
    return option ? option.value : '';
  });
  if (requestType) await type.selectOption(requestType);

  for (const stepNumber of ['1', '2']) {
    const step = page.locator(`[data-request-step="${stepNumber}"]`);
    await satisfyVisibleRequiredFields(step);
    await step.locator('[data-request-next]').click();
    await page.waitForTimeout(75);
  }

  const step3 = page.locator('[data-request-step="3"]');
  await satisfyVisibleRequiredFields(step3);
  const email = step3.locator('[name="email"]');
  if (await email.count()) await email.fill('guest@example.com');
  const name = step3.locator('[name="name"]');
  if (await name.count()) await name.fill('Test Guest');
  const consent = step3.locator('[name="privacy_consent"]');
  if (await consent.count() && !(await consent.isChecked())) await consent.check();
  return step3;
}

const directFormUrl = 'https://formsubmit.co/' + ['contact', '@', 'aventuraksa', '.com'].join('');
const browser = await chromium.launch({ headless: true });

try {
  for (const language of ['ar', 'en', 'es']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let intercepted = null;
    let oldAjaxCalls = 0;
    const pageErrors = [];

    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('https://formsubmit.co/ajax/**', route => {
      oldAjaxCalls += 1;
      route.abort();
    });
    await page.route(directFormUrl, async route => {
      const request = route.request();
      const fields = new URLSearchParams(request.postData() || '');
      intercepted = { url: request.url(), method: request.method(), fields, contentType: request.headers()['content-type'] };
      const returnUrl = fields.get('_next') || baseUrl + '/contact.html?invalid=1';
      await route.fulfill({ status: 302, headers: { location: returnUrl } });
    });

    await page.goto(baseUrl + '/contact.html' + (language === 'ar' ? '' : '?lang=' + language), { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('load').catch(() => {});
    const step3 = await reachFinalStep(page);
    await step3.locator('[data-request-back]').click();
    await page.locator('[data-request-step="2"] [data-request-next]').click();
    const milestones = await page.evaluate(()=>(window.dataLayer||[])
      .filter(e=>e[0]==='event' && /^request_step_[23]_reached$/.test(e[1]))
      .map(e=>[e[1],Object.keys(e[2])]));
    check(JSON.stringify(milestones)===JSON.stringify([['request_step_2_reached',[]],['request_step_3_reached',[]]]),
      language + ': steps recorded once without guest data');
    check(await step3.isVisible(), 'native ' + language + ': final booking step reachable');
    await step3.locator('[name="submissionChannel"][value="email"]').check().catch(() => {});
    await step3.locator('[data-submit-channel-button]').click();
    await page.waitForURL(url => url.searchParams.has('sent'), { timeout: 10000 }).catch(() => {});

    check(Boolean(intercepted), 'native ' + language + ': browser navigated to FormSubmit provider');
    check(oldAjaxCalls === 0, 'native ' + language + ': no cross-site AJAX fetch request');
    if (intercepted) {
      const fields = intercepted.fields;
      const ref = fields.get('request_reference') || '';
      check(intercepted.method === 'POST', 'native ' + language + ': standard POST method');
      check((intercepted.contentType || '').includes('application/x-www-form-urlencoded'), 'native ' + language + ': browser form encoding');
      check(fields.get('name') === 'Test Guest', 'native ' + language + ': customer name preserved');
      check(fields.get('email') === 'guest@example.com', 'native ' + language + ': customer email preserved');
      check(/^AVE-\d{8}-[A-Z0-9]+$/.test(ref), 'native ' + language + ': valid reference');
      check(fields.get('request_language') === language, 'native ' + language + ': correct language');
      check((fields.get('request_summary') || '').includes(ref) && (fields.get('request_summary') || '').includes('Test Guest'), 'native ' + language + ': booking details preserved');
      check((fields.get('_subject') || '').includes(ref), 'native ' + language + ': subject retains reference');
      check(fields.get('_replyto') === 'guest@example.com', 'native ' + language + ': reply-to preserved');
      check(fields.get('_captcha') === 'false', 'native ' + language + ': no additional CAPTCHA');
      check((fields.get('_next') || '').includes('sent=' + ref), 'native ' + language + ': provider return URL carries reference');
      check(new URL(page.url()).searchParams.get('sent') === ref, 'native ' + language + ': provider return establishes success context');
    }
    check(await page.locator('[data-request-success]').isVisible(), 'native ' + language + ': success appears on provider return');
    check((await page.locator('[data-form-status]').textContent() || '').trim() === '', 'native ' + language + ': no misleading email network error');
    check(pageErrors.length === 0, 'native ' + language + ': no uncaught JavaScript error');
    const completions = () => page.evaluate(() => (window.dataLayer || []).filter(e => e[1] === 'request_completed').length);
    check(await completions() === 1, language + ': one completion on correlated redirect');
    await page.reload();
    check(await completions() === 0 && await page.locator('[data-request-success]').isHidden(), language + ': reload cannot replay completion');
    await page.goto(baseUrl + '/contact.html?sent=AVE-20261218-UNKNOWN&lang=' + language);
    check(await completions() === 0 && await page.locator('[data-request-success]').isHidden(), language + ': unrelated reference ignored');
    await page.close();
  }

  const page = await browser.newPage();
  await page.goto(baseUrl + '/contact.html', { waitUntil: 'domcontentloaded' });
  const blocked = await browser.newPage();
  await blocked.addInitScript(()=>localStorage.setItem('aventura_analytics_consent_v1','denied'));
  await blocked.goto(baseUrl+'/contact.html');
  await reachFinalStep(blocked);
  check(await blocked.evaluate(()=>!(window.dataLayer||[]).some(e=>e[0]==='event' && /^request_step_/.test(e[1]))),
    'denied analytics sends no step milestones');
  await blocked.close();
  const broken = await browser.newPage();
  await broken.route('https://**',route=>route.abort());
  await broken.route('**/contact-submission.js*', route=>route.fulfill({contentType:'application/javascript',
    body:'window.AVENTURA_CONTACT_SUBMISSION={submitNative(){throw Error("fixture")}};'}));
  await broken.goto(baseUrl+'/contact.html');
  const failedFinal=await reachFinalStep(broken);
  await failedFinal.locator('[data-submit-channel-button]').click();
  check(await broken.evaluate(()=>(window.dataLayer||[]).filter(e=>e[1]==='request_email_prepare_error').length===1
    && !(window.dataLayer||[]).some(e=>e[1]==='request_completed')), 'client failure recorded without completion');
  await broken.close();
  const clock = await page.evaluate(() => window.AVENTURA_CONTACT_REQUEST_DATA.createRequestId({date:new Date('2026-12-18T23:00:00Z'), random:()=>0}));
  check(clock === 'AVE-20261219-0000', 'Riyadh date after local midnight and fixed-size token');
  const invalid = await page.evaluate(() => {
    try {
      window.AVENTURA_CONTACT_SUBMISSION.submitNative(new FormData(), 'BAD-REFERENCE', 'ar');
      return 'NO_ERROR';
    } catch (error) {
      return error.code;
    }
  });
  check(invalid === 'EMAIL_INVALID_PAYLOAD', 'native: invalid request is blocked before navigation');
  await page.evaluate(() => {
    window.open = () => null;
    document.querySelector('[data-contact-form]').requestSubmit();
  });
  const countEvent = name => page.evaluate(key=>(window.dataLayer||[]).filter(e=>e[1]===key).length,name);
  check(await countEvent('request_submit_attempt') === 0, 'validation failures do not count as provider attempts');
  const finalStep = await reachFinalStep(page);
  await finalStep.locator('[name="submissionChannel"][value="whatsapp"]').check();
  await finalStep.locator('[data-submit-channel-button]').click();
  check(await countEvent('request_submit_attempt') === 1, 'valid handoff triggers one attempt');
  check(await countEvent('request_whatsapp_ready') === 1, 'WhatsApp message prepared');
  check(await countEvent('request_completed') === 0, 'WhatsApp handoff never counts as email completion');
  await page.close();
} finally {
  await browser.close();
}

if (failures) {
  console.error('\n' + failures + ' native contact browser test(s) failed.');
  process.exit(1);
}
console.log('\nAll native FormSubmit browser checks passed.');

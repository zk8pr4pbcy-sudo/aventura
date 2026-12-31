import { chromium } from 'playwright';

const baseUrl = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
const intakeUrl = 'https://api.aventuraksa.com/api/requests';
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

const browser = await chromium.launch({ headless: true });

try {
  for (const { lang, query } of [
    { lang: 'ar', query: '' },
    { lang: 'en', query: '?lang=en' },
    { lang: 'es', query: '?lang=es' }
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    let intercepted = null;
    page.on('pageerror', (error) => errors.push(error.message));

    await page.route(intakeUrl, async (route) => {
      const request = route.request();
      intercepted = {
        method: request.method(),
        url: request.url(),
        body: request.postData() || ''
      };
      await route.fulfill({
        status: 202, headers: {'Access-Control-Allow-Origin':new URL(baseUrl).origin},
        contentType: 'application/json',
        body: JSON.stringify({ success: true, state:'accepted', reference:request.postDataJSON().request_reference })
      });
    });

    await page.route('https://www.googletagmanager.com/**', route => route.abort());
    await page.addInitScript(() => {
      window.__testGA = [];
      window.gtag = (...args) => window.__testGA.push(args);
      localStorage.setItem('aventura_cookie_notice_v1', 'seen');
      localStorage.setItem('aventura_analytics_consent_v1', 'granted');
    });
    const separator = query ? '&' : '?';
    await page.goto(`${baseUrl}/contact.html${query}${separator}sent=AVE-20261231-TEST`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('load').catch(() => {});
    check(await page.locator('[data-request-success]').isHidden(), `submission ${lang}: URL reference alone cannot show success`);
    check(await page.evaluate(() => !window.__testGA.some(e => e[1] === 'request_completed')), `submission ${lang}: URL reference alone cannot emit completion`);
    await page.locator('#type').evaluate(el => el.dispatchEvent(new Event('change', { bubbles: true })));
    check(await page.evaluate(() => !window.__testGA.some(e => e[1] === 'request_type_selected')), `submission ${lang}: synthetic change is ignored`);
    const step3 = await reachFinalStep(page);
    check(await step3.isVisible(), `submission ${lang}: final step is reachable`);

    await step3.locator('[name="submissionChannel"][value="email"]').check().catch(() => {});
    check(await page.locator('[data-i18n="contact.afterRequest"]').isVisible(), `submission ${lang}: proposal and price explanation is visible`);
    await step3.locator('[name="email"]').fill('invalid-email');
    await step3.locator('[data-submit-channel-button]').click();
    await page.waitForTimeout(100);
    check(!intercepted, `submission ${lang}: invalid email is blocked before network request`);
    check((await page.locator('[data-form-status]').textContent()).trim().length > 0, `submission ${lang}: invalid email error is shown`);
    check(await step3.locator('[name="name"]').inputValue() === 'Test Guest', `submission ${lang}: details survive validation error`);
    check(await page.evaluate(() => window.__testGA.some(e => e[1] === 'request_block_invalid_email')), `submission ${lang}: invalid email blocker measured`);
    await step3.locator('[name="email"]').fill('guest@example.com');
    await step3.locator('[data-submit-channel-button]').click();
    await page.waitForTimeout(250);

    check(errors.length === 0, `submission ${lang}: no uncaught JavaScript errors`);
    check(Boolean(intercepted), `submission ${lang}: Cloudflare request is issued`);
    if (intercepted) {
      check(intercepted.url === intakeUrl, `submission ${lang}: uses the Aventura API`);
      check(intercepted.method === 'POST', `submission ${lang}: request method is POST`);
      let sent = {};
      try { sent = JSON.parse(intercepted.body); } catch (error) {}
      check(sent.privacy_consent === 'yes' && sent.submissionChannel === 'email', 'Cloudflare consent and channel');
      check(sent.name === 'Test Guest', `submission ${lang}: customer name value is sent`);
      check(sent.email === 'guest@example.com', `submission ${lang}: customer email value is sent`);
      check(/^AVE-\d{8}-[A-Z0-9]+$/.test(sent.request_reference || ''), `submission ${lang}: booking reference value is sent`);
      check(sent.request_language === lang, `submission ${lang}: active language is sent`);
      check(typeof sent.request_summary === 'string' && sent.request_summary.includes(sent.request_reference || 'NO-REFERENCE') && sent.request_summary.includes('Test Guest'), `submission ${lang}: booking summary carries reference and customer`);
      check(typeof sent._subject === 'string' && sent._subject.includes(sent.request_reference || 'NO-REFERENCE'), `submission ${lang}: subject carries reference`);
      check(sent._replyto === 'guest@example.com', `submission ${lang}: reply-to is correct`);
    }
    check(await page.locator('[data-request-success]').isVisible(), `submission ${lang}: success UI appears after accepted Cloudflare response`);
    const measured = await page.evaluate(() => window.__testGA.filter(e => e[0] === 'event').map(e => e[1]));
    for (const event of ['request_form_started','request_step_2_reached','request_step_3_reached','request_submit_attempt','request_completed']) {
      check(measured.includes(event), `submission ${lang}: GA4 records ${event}`);
    }
    check(measured.filter(e => e === 'request_completed').length === 1, `submission ${lang}: accepted email counted once`);
    check(!measured.includes('request_whatsapp_ready'), `submission ${lang}: email acceptance is not WhatsApp handoff`);
    check((await page.locator('[data-contact-form]').getAttribute('aria-busy')) === 'false', `submission ${lang}: busy state clears after success`);
    await page.close();
  }

  // Exercise the secondary channel without opening WhatsApp or sending an actual request.
  for (const viewport of [{ width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    await page.route('https://www.googletagmanager.com/**', route => route.abort());
    await page.route(intakeUrl, route => route.abort());
    await page.addInitScript(() => {
      window.__testGA = [];
      window.gtag = (...args) => window.__testGA.push(args);
      window.__testOpen = [];
      window.open = (...args) => { window.__testOpen.push(args); return null; };
      localStorage.setItem('aventura_cookie_notice_v1', 'seen');
      localStorage.setItem('aventura_analytics_consent_v1', 'granted');
    });
    await page.goto(`${baseUrl}/contact.html?lang=ar`, { waitUntil: 'domcontentloaded' });
    check(await page.locator('[data-contact-form] [data-aventura-whatsapp-link]').count() === 0, `quick inquiry ${viewport.width}: no new direct WhatsApp link in form`);
    const step = await reachFinalStep(page);
    await step.locator('[name="submissionChannel"][value="whatsapp"]').check();
    await step.locator('[data-submit-channel-button]').click();
    await page.waitForTimeout(150);
    const result = await page.evaluate(() => ({ events: window.__testGA.map(e => e[1]), opens: window.__testOpen.length }));
    check(result.opens === 1, `WhatsApp ${viewport.width}: handoff opens once`);
    check(result.events.includes('request_whatsapp_ready') && !result.events.includes('request_completed'), `WhatsApp ${viewport.width}: handoff does not count as accepted email`);
    await page.close();
  }

  for (const failureLang of ['ar', 'en', 'es']) {
  const failurePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const retryBodies = [];
  await failurePage.route(intakeUrl, async (route) => {
    retryBodies.push(route.request().postData() || '');
    await route.fulfill({
      status: 500, headers: {'Access-Control-Allow-Origin':new URL(baseUrl).origin},
      contentType: 'application/json',
      body: JSON.stringify({ success: false })
    });
  });
  await failurePage.goto(`${baseUrl}/contact.html?lang=${failureLang}`, { waitUntil: 'domcontentloaded' });
  await failurePage.waitForLoadState('load').catch(() => {});
  const failureStep = await reachFinalStep(failurePage);
  await failureStep.locator('[name="submissionChannel"][value="email"]').check().catch(() => {});
  const submit = failureStep.locator('[data-submit-channel-button]');
  await submit.click();
  await failurePage.waitForTimeout(250);
  const statusText = String(await failurePage.locator('[data-form-status]').textContent().catch(() => '') || '').trim();
  check(statusText.length > 0, 'submission failure: localized error status is shown');
  check(!(await failurePage.locator('[data-request-success]').isVisible()), 'submission failure: success UI stays hidden');
  check(!(await submit.isDisabled()), 'submission failure: submit button is re-enabled');
  check((await failurePage.locator('[data-contact-form]').getAttribute('aria-busy')) === 'false', 'submission failure: busy state clears');
  check(await failurePage.locator('[data-email-recovery]').isVisible(), `outage ${failureLang}: recovery actions are visible`);
  check(await failurePage.locator('[name="email"]').inputValue() === 'guest@example.com', `outage ${failureLang}: visitor details are retained`);
  check(await failurePage.locator('[data-contact-form]').getAttribute('data-email-error') === 'EMAIL_SERVICE_UNAVAILABLE', `outage ${failureLang}: 500 is classified correctly`);
  const recoveryUrl = new URL(await failurePage.locator('[data-email-recovery-whatsapp]').getAttribute('href'));
  const recoveryText = recoveryUrl.searchParams.get('text');
  const reference = recoveryText.match(/AVE-\d{8}-[A-Z0-9]+/)[0];
  check(recoveryUrl.hostname === 'wa.me' && recoveryText.includes('guest@example.com'), `outage ${failureLang}: WhatsApp carries the failed request`);
  check(recoveryText.includes(reference) && statusText.includes(reference), `outage ${failureLang}: recovery and error share a reference`);
  check(recoveryText.includes('استفسار') || recoveryText.includes('enquiry') || recoveryText.includes('consulta'), `outage ${failureLang}: fallback is an existing-request status enquiry`);
  check(new URL(failurePage.url()).hostname === '127.0.0.1', `outage ${failureLang}: stays on own site instead of provider 500 page`);
  check(statusText.includes('EMAIL_SERVICE_UNAVAILABLE 500'), `outage ${failureLang}: HTTP 500 diagnosis is visible`);
  await submit.click();
  await failurePage.waitForTimeout(250);
  check(retryBodies.length === 2 && retryBodies.every(body => body.includes(reference)), `outage ${failureLang}: explicit retries retain the reference`);
  await failurePage.close();
  }

  const missingTransportPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await missingTransportPage.route('**/assets/js/contact-submission.js*', async (route) => route.abort());
  await missingTransportPage.goto(`${baseUrl}/contact.html?lang=en`, { waitUntil: 'domcontentloaded' });
  await missingTransportPage.waitForLoadState('load').catch(() => {});
  const missingTransportStep = await reachFinalStep(missingTransportPage);
  await missingTransportStep.locator('[name="submissionChannel"][value="email"]').check().catch(() => {});
  const missingTransportSubmit = missingTransportStep.locator('[data-submit-channel-button]');
  await missingTransportSubmit.click();
  await missingTransportPage.waitForTimeout(150);
  const missingTransportStatus = String(await missingTransportPage.locator('[data-form-status]').textContent().catch(() => '') || '').trim();
  check(missingTransportStatus.length > 0, 'missing transport: localized error status is shown');
  check(!(await missingTransportPage.locator('[data-request-success]').isVisible()), 'missing transport: success UI stays hidden');
  check(!(await missingTransportSubmit.isDisabled()), 'missing transport: submit button remains enabled');
  check((await missingTransportPage.locator('[data-contact-form]').getAttribute('aria-busy')) === 'false', 'missing transport: form never gets stuck busy');
  await missingTransportPage.close();
} finally {
  await browser.close();
}

if (failures) {
  console.error(`\n${failures} contact submission browser check(s) failed.`);
  process.exit(1);
}
console.log('\nAll intercepted contact submission browser checks passed.');

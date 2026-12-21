import { chromium } from 'playwright';

const baseUrl = process.env.AVENTURA_TEST_BASE_URL || 'http://127.0.0.1:4173';
let failures = 0;
const formSubmitUrl = 'https://aventura-intake-pilot.zk8pr4pbcy.workers.dev/api/requests';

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

const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const pageErrors = [];
  let submitCount = 0;
  let submittedPayload = '';

  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.route('**/data/curated-events.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(fixture)
  }));
  await page.route(formSubmitUrl, async (route) => {
    const headers = {'access-control-allow-origin':'*','access-control-allow-methods':'POST','access-control-allow-headers':'content-type'};
    if (route.request().method()==='OPTIONS') return route.fulfill({status:204,headers});
    submitCount += 1;
    submittedPayload = route.request().postData() || '';
    await route.fulfill({
      status: 202, headers,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, state:'accepted',reference:JSON.parse(submittedPayload).request_reference })
    });
  });

  await page.goto(`${baseUrl}/event-request/?source=curated-calendar&event=fixture-event&lang=en`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-event-shell]').waitFor({ state: 'visible' });

  check(pageErrors.length === 0, 'event request: no uncaught JavaScript errors');
  check(await page.locator('html').getAttribute('lang') === 'en', 'event request: English query language is applied');
  check(await page.locator('html').getAttribute('dir') === 'ltr', 'event request: English direction is LTR');
  check((await page.locator('[data-event-title]').textContent() || '').trim() === 'Test Event', 'event request: selected event title loads from curated data');
  check((await page.locator('[data-event-location]').textContent() || '').trim() === 'Jeddah Superdome', 'event request: selected event location loads');
  check((await page.locator('#eventRequestDate').getAttribute('min')) === startDate, 'event request: attendance date starts at event start');
  check((await page.locator('#eventRequestDate').getAttribute('max')) === endDate, 'event request: attendance date is capped at event end');
  check((await page.locator('#eventRequestDate').inputValue()) === startDate, 'event request: attendance date is prefilled');
  check(await page.locator('[data-event-request-form]').count() === 1, 'event request: dedicated form exists');
  check(await page.locator('script[src*="contact-wizard"]').count() === 0, 'event request: main contact wizard runtime is not loaded');
  check(await page.locator('script[src*="contact-submission"]').count() === 0, 'event request: main contact submission runtime is not loaded');

  const homeHref = await page.locator('site-header .brand').first().getAttribute('href');
  const aboutHref = await page.locator('[data-nav="about"]').getAttribute('href');
  const backHref = await page.locator('.event-request-back').getAttribute('href');
  check(isRootPageHref(homeHref, 'index.html'), 'event request: header home link resolves to the site root');
  check(isRootPageHref(aboutHref, 'about.html'), 'event request: header navigation does not remain inside /event-request/');
  check(isRootPageHref(backHref, 'index.html'), 'event request: back-to-calendar link resolves to the root homepage');

  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check(!mobileOverflow, 'event request: mobile layout has no horizontal overflow');

  await page.locator('#eventRequestName').fill('Test Guest');
  await page.locator('#eventRequestPhone').fill('+966500000000');
  await page.locator('#eventRequestGuests').fill('3');
  await page.locator('input[name="privacy_consent"]').check();
  await page.locator('[data-event-submit]').click();
  await page.locator('[data-event-service-error]').waitFor({ state: 'visible' });
  check(submitCount === 0, 'event request: form does not submit without a selected service');

  await page.locator('[data-event-services] input[value="private_transport"]').check();
  await page.locator('[data-event-submit]').click();
  await page.locator('[data-event-success]').waitFor({ state: 'visible' });
  check(submitCount === 1, 'event request: valid request submits exactly once');
  check(submittedPayload.includes('curated_event'), 'event request: submission identifies curated event request type');
  check(submittedPayload.includes('fixture-event'), 'event request: submission carries event ID');
  check(submittedPayload.includes('private_transport'), 'event request: submission carries selected service code');
  check(page.url().includes('/event-request/'), 'event request: successful AJAX submission stays on dedicated route');

  await page.locator('[data-language="ar"]').first().click();
  await page.waitForFunction(() => document.documentElement.lang === 'ar');
  await page.waitForFunction(() => document.querySelector('[data-event-i18n="title"]')?.textContent?.includes('نسّق تجربتك'));
  await page.waitForFunction(() => (document.querySelector('site-header .brand')?.getAttribute('href') || '').startsWith('/index.html'));
  check(await page.locator('html').getAttribute('dir') === 'rtl', 'event request: live Arabic switch updates direction to RTL');
  check((await page.locator('[data-event-title]').textContent() || '').trim() === 'فعالية اختبار', 'event request: live Arabic switch rerenders event content');
  check(isRootPageHref(await page.locator('site-header .brand').first().getAttribute('href'), 'index.html'), 'event request: language switching keeps home navigation on the site root');
  check(isRootPageHref(await page.locator('[data-nav="contact"]').getAttribute('href'), 'contact.html'), 'event request: language switching keeps navigation links on the site root');
  await page.close();

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await desktop.route('**/data/curated-events.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) }));
  await desktop.goto(`${baseUrl}/event-request/?event=fixture-event&lang=es`, { waitUntil: 'domcontentloaded' });
  await desktop.locator('[data-event-shell]').waitFor({ state: 'visible' });
  const contextBox = await desktop.locator('.event-request-context').boundingBox();
  const formBox = await desktop.locator('.event-request-form-card').boundingBox();
  check(Boolean(contextBox && formBox && Math.abs(contextBox.y - formBox.y) < 8), 'event request: desktop event context and form align side-by-side');
  check((await desktop.locator('[data-event-i18n="formTitle"]').textContent() || '').includes('¿Qué quieres'), 'event request: Spanish form copy renders');
  check(isRootPageHref(await desktop.locator('[data-nav="partners"]').getAttribute('href'), 'partners.html'), 'event request: Spanish navigation also resolves to the root site');
  await desktop.close();

  const unavailable = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await unavailable.route('**/data/curated-events.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) }));
  await unavailable.goto(`${baseUrl}/event-request/?event=does-not-exist`, { waitUntil: 'domcontentloaded' });
  await unavailable.locator('[data-event-error]').waitFor({ state: 'visible' });
  check(await unavailable.locator('[data-event-shell]').isHidden(), 'event request: invalid event never exposes the form');
  await unavailable.locator('[data-language="en"]').first().click();
  await unavailable.waitForFunction(() => document.documentElement.lang === 'en');
  await unavailable.waitForFunction(() => (document.querySelector('site-header .brand')?.getAttribute('href') || '').startsWith('/index.html'));
  check(isRootPageHref(await unavailable.locator('site-header .brand').first().getAttribute('href'), 'index.html'), 'event request: unavailable state keeps home navigation valid after language switch');
  await Promise.all([
    unavailable.waitForLoadState('domcontentloaded'),
    unavailable.locator('site-header .brand').first().click()
  ]);
  const navigationPath = new URL(unavailable.url()).pathname;
  check(navigationPath === '/' || navigationPath === '/index.html', 'event request: tapping the Aventura logo actually returns to the homepage');
  await unavailable.close();
} finally {
  await browser.close();
}

if (failures) {
  console.error(`\n${failures} Event Request browser check(s) failed.`);
  process.exit(1);
}

console.log('\nAll Event Request browser checks passed.');

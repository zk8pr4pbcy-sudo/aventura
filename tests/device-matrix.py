"""After building _site, run python tests/device-matrix.py ENGINE with Playwright."""
import os, sys, re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

engine = sys.argv[1]
cases = {
    "chromium": ["Pixel 7", "Pixel 7 landscape", "Galaxy Tab S4",
                 "Galaxy Tab S4 landscape", (1280,720), (1281,800), (1366,768),
                 (1440,900), (1501,900), (1536,864), (1920,1080)],
    "firefox": [(1280,720),(1366,768),(1536,864),(1920,1080)],
    "webkit": ["iPad Mini", "iPad Mini landscape", "iPad Pro 11",
               "iPad Pro 11 landscape", "iPhone 15 Pro", "iPhone 15 Pro landscape"]
}
root = Path('_site').resolve()
def local(route):
    u = urlsplit(route.request.url)
    path = (root / (u.path.lstrip('/') or 'index.html')).resolve()
    if u.hostname == 'pilot.test' and path.is_relative_to(root) and path.is_file():
        route.fulfill(path=str(path))
    else:
        route.abort()

header = """() => {
  const nav = document.querySelector('.nav-toggle');
  const sel = ['.site-header .brand-logo','.header-actions > *'];
  if (!nav.offsetWidth) sel.push('.site-header .nav-link');
  const items = [...document.querySelectorAll(sel.join(','))].filter(e=>e.offsetWidth)
    .map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
  return items.every((box,i)=>box.left>=-1 && box.right<=innerWidth+1 &&
    (!i || items[i-1].right<=box.left+1));
}"""
errors=[]
with sync_playwright() as p:
    browser=getattr(p, engine).launch(executable_path=os.getenv('MATRIX_BROWSER'),headless=True)
    print(engine,browser.version,flush=True)
    for case in cases[engine]:
        opts=p.devices[case] if isinstance(case,str) else {'viewport':dict(width=case[0],height=case[1])}
        page=browser.new_page(**opts,reduced_motion='reduce')
        page.route('**/*',local)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(4500)
        for lang in ['ar','en','es']:
            try:
                for path in ['index.html','experience-historic-jeddah.html','contact.html?request=historic-walk']:
                    page.goto('https://pilot.test/'+path+('&' if '?' in path else '?')+'lang='+lang)
                    page.evaluate('document.fonts.ready')
                    assert page.evaluate('document.documentElement.lang')==lang,'language'
                    delta=page.evaluate('document.documentElement.scrollWidth-innerWidth')
                    assert delta<=1,('overflow',delta)
                    assert page.evaluate(header),'header'
                    notice=page.locator('[data-aventura-banner-mode=notice] button').first
                    if notice.is_visible(): notice.click()
                    if path=='index.html':
                        toggle=page.locator('.nav-toggle')
                        if toggle.is_visible():
                            toggle.click()
                            page.locator('.primary-nav [data-nav=contact]').click()
                            page.wait_for_url(re.compile(r'.*/contact\.html.*'))
                        else:
                            page.locator('.site-header .header-plan').click()
                            page.wait_for_url(re.compile(r'.*/contact\.html.*'))
                    if path.startswith('contact'):
                        page.locator('#guests').fill('5')
                        nxt=page.locator('[data-request-step="1"] [data-request-next]')
                        nxt.click()
                        page.locator('#guest-limit-error').wait_for(state='visible')
                        page.locator('[data-switch-walk=historic-group]').click()
                        assert page.locator('#guests').input_value()=='5','guest count'
                        nxt.click()
                        page.locator('[data-request-step="2"]').wait_for(state='visible')
                print('PASS',case,lang,flush=True)
            except Exception as exc:
                msg=(case,lang,path,str(exc)[:300])
                print('FAIL',msg,flush=True)
                errors.append(msg)
        page.close()
    browser.close()
if errors:
    print('Issues:',len(errors))
    sys.exit(1)

import fs from 'node:fs';
import path from 'node:path';

// Public site key only. The verification secret belongs to the Worker.
const key = process.env.TURNSTILE_SITE_KEY || '';
if (key && !/^[a-zA-Z0-9_-]{10,80}$/.test(key)) throw Error('Invalid Turnstile site key');

export function hardenHtml(html, route) {
  const widget = key ? ' https://challenges.cloudflare.com' : '';
  // The directory routes resolve their scripts and links from the parent.
  const bases = html.match(/<base\b[^>]*>/gi) || [];
  const expected = new Map([
    ['event-request/index.html','<base href="../">'],
    ['jeddah-picks/index.html','<base href="../">'],
    ['jeddah-picks/request/index.html','<base href="../../">']
  ]).get(route);
  if (bases.length > 1 || bases[0] !== expected) {
    throw Error('Unexpected document base in ' + route);
  }
  const policy = [
    "default-src 'self'", bases.length ? "base-uri 'self'" : "base-uri 'none'", "object-src 'none'", "script-src-attr 'none'",
    "script-src 'self' https://www.googletagmanager.com" + widget,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://www.google-analytics.com https://www.googletagmanager.com",
    "font-src 'self' data: https://www.gstatic.com",
    "connect-src 'self' https://aventura-intake-pilot.zk8pr4pbcy.workers.dev https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com",
    key ? "frame-src https://challenges.cloudflare.com" : "frame-src 'none'",
    "form-action 'self'", "upgrade-insecure-requests"
  ].join('; ');
  const tag = '<meta http-equiv="Content-Security-Policy" content="' + policy + '">';
  const old = /<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>/i;
  html = html.replace(old, '').replace(/<meta\s+name=["']referrer["'][^>]*>/ig,'');
  const security = tag + '<meta name="referrer" content="strict-origin-when-cross-origin">' +
    (key ? '<meta name="av-turnstile" content="'+key+'">' : '');
  html = html.replace(/<head\b[^>]*>(?:\s*<meta charset=[^>]+>)?/i, m=>m+security+
    (key ? '<script src="/assets/js/intake-verification.js?v=1" defer></script>' : ''));
  if (!html.includes(tag)) throw Error('HTML document missing head');
  return html.replace(/(assets\/js\/(?:ga4|contact-submission|intake)\.js)(?:\?v=[^"']*)?(?=["'])/g,'$1?v=secure-20261223');
}

export function safeAsset(src) {
  const name = path.basename(src);
  return !fs.lstatSync(src).isSymbolicLink() &&
    (!name.startsWith('.') || name === '.nojekyll' || name === '.well-known') &&
    !/\.(?:env|crt|der|key|pem|p12|pfx|sql|sqlite3?|db|log|bak|map|mjs|zip|tgz|tar|tar\.gz|dump|old|swp|orig|backup)$/i.test(name) &&
    !/^(?:wrangler\.|package(?:-lock)?\.json$|(?:credentials|secrets?|service[-_]?account)\.(?:json|ya?ml)$|.*~$)/i.test(name);
}

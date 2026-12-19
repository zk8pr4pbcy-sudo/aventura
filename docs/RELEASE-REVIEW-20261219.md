# Pilot review · 19 December 2026

Baseline ab82361. No permission to publish. No edits to main, form provider, translations, tracking or live GitHub schedules. The separate conversation visit monitor was changed to hourly at minute 30, Riyadh time. This changes polling only. The actual arrival of the next notification was not observed.

## Changes

- Preserved Alexandria as a variable font. Converted the existing TTF to WOFF2 via fontTools, compared all 969 Unicode mappings and kept TTF fallback. Updated the theme cache key and font preload in the Arabic root HTML build pass. The browser downloaded 126,152 bytes instead of 332,488 for the font.
- Added seven localized format summaries using existing translation keys on Historic Jeddah and Sea. Included guest limits and duration or transport before the request action. Added styles for the summaries and an anchor for the format section. Compared H1 through H3 markup in all 24 root build outputs with the previous build. All matched.
- Rendered a two-level BreadcrumbList on nine Arabic experience templates using their actual headings and URLs. Three sitemap files each contain 24 distinct entries. These checks cannot establish search index coverage, traffic attribution or recommendations by AI systems.

## Local measurements

Median observed LCP in ms across three fresh Chromium contexts per cell, Arabic, 844px high, loopback HTTP server, simulated 40 ms latency and 1,250,000 bytes/sec download. External HTTPS blocked. Observer sampled 1.45s after fonts ready. Build before and after, 36 loads in total. This small lab sample is noisy. Initial unthrottled tests showed mixed times too. Some desktop loads slowed. No field Core Web Vitals or INP claim.

| Page | 390 before | 390 after | 1440 before | 1440 after |
|---|---:|---:|---:|---:|
| Home |816|780|836|928|
| Request |704|660|724|724|
| Historic |760|776|816|812|

## Checks and remaining gates

- Build and validate-site passed. All 13 contract scripts passed. New release-artifact.mjs checks the built font, summaries, breadcrumbs and selected static protections in 24 root files including CSP object-src, script directives and new-tab links. No external security or live header certification.
- After building, serve _site on 127.0.0.1 port 4173. Run pilot, seo, contact-submission, format-facts and locale-matrix browser scripts with Node and Playwright. All five passed with Chromium. External delivery was intercepted. Confirmed matching return emits one completion, refresh and unrelated references do not, WhatsApp is separate.
- One earlier matrix run recorded a 404 on perfume-sea-story.webp during concurrent rebuild. File verified and complete stable rerun passed 156/156. New touch test at 375px checked seven offer labels in each language against dictionaries and expected capacity. Neither native iOS nor exhaustive human proofreading is covered.
- Open items include independent GA4 and Search Console account checks, iPhone hardware, field performance, real conversion reconciliation, and live monitoring validation after approval. Do not infer a release score or real sales from synthetic checks.

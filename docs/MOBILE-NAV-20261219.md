# Mobile review · 19 December 2026

Base ab2016e. Pilot only. No publishing or live monitoring changes.

The fixed WhatsApp button overlapped headings, offer areas and footer text in the earlier phone captures. At 680 CSS px and below, the existing localized link moves into the header. Above that breakpoint it returns to its original desktop slot. The number, footer link, tracking and form destination are unchanged. The three menu bars share a single grid cell and the menu has a localized accessible label. The static build refreshes the affected stylesheet, app and dictionary URLs, including nested pages.

## Checks

- Initial testing identified clipping at small widths. A narrower logo and header gaps corrected it. On rapid desktop-to-mobile resizing the initial geometry read also occasionally returned desktop logo sizes. The test now waits two animation frames after reparenting to measure the settled layout. The first transient frame was not certified.
- tests/mobile-contact-browser.mjs passed 81 checks covering home, contact and sea in Arabic, English and Spanish, with widths 320, 360, 375, 390, 430, 680, 681 and 1440 plus a return to 390. Verified the unchanged destination, no horizontal collisions in the mobile header, a 44px WhatsApp target, opening the menu and closing via Escape. No WhatsApp message was sent.
- The initial VIP pilot test read the Arabic HTML fallback before deferred scripts finished on Spanish navigation. The requested URL contained lang=es. Waiting for DOMContentLoaded on the contact destination before the same assertion resolved the timing issue. The rerun passed for all three languages at 390 and 1440.
- Local Chromium passed browser-smoke, contact-submission with simulated provider, curated-calendar, full-review and 156 locale matrix cases. All 13 contract scripts, contact-delivery-errors, release-artifact and site validation passed. All 1,248 previous base dictionary values per language were unchanged. The build includes 1,273 keys per language after supplemental dictionaries.
- WebKit using an emulated iPhone 15 Pro passed the four-page flow in three languages including a visible header contact link, a menu within the viewport and a guest count correction. Native hardware and live GA4 delivery remain unverified.

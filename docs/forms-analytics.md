# Forms And Analytics

## Contact Form

The contact form is `src/page-modules/contact/contact-form/index.tsx`.

It is a client component that:

- Validates required fields in the browser.
- Uses a local text honeypot with a meaningless name (`HONEYPOT_FIELD`, never
  `company`, `url` or anything else browsers autofill) and a hidden `botcheck`
  checkbox honeypot.
- Submits JSON to the eSEOspace lead relay (`LEAD_ENDPOINT`, `https://eseospace-leads.vercel.app/api/lead`), with the visit record from `src/lib/lead-source.ts`
  (first and latest outside touch, landing page, pages viewed). No site env var is needed.
- Labels every form control visibly and for assistive technology and shows keyboard focus
  styles on fields and submit/dismiss controls.
- Reminds visitors to keep messages brief, avoid sensitive clinical details,
  and use emergency services for immediate help.
- Shows inline errors for validation or delivery failures.
- Shows a success flower state and toast after submission.
- Tracks `inquiry_submitted` with Vercel Analytics only after a successful human submission.

This direct-submit path is intentional. It keeps the site static: the practice's
Vercel team holds no mail credentials, so delivery runs on eSEOspace's service.

## Lead Relay (since 13 Dec 2026)

The relay lives in the eSEOspace `eseospace-leads` project (`api/lead.js`). For
`ruzickapsychology.com` it:

1. Accepts posts only from `https://www.ruzickapsychology.com` and the apex domain.
2. Screens the inquiry with the eSEOspace fleet spam rules. Held spam and sales
   pitches go to eSEOspace for review, never to the practice.
3. Emails `Christina@ruzickapsychology.com` (fixed in the relay, never taken from the
   request) from `no-reply@eseospace.com` with Reply-To set to the visitor, BCC
   `hello@eseospace.com`, including a "where this lead came from" section.
4. Stores the inquiry in the eSEOspace leads backend and counts it on the leads dashboard.

Testing: an inquiry sent with an `@eseospace.com` email address, or from a local
build (`http://localhost:*`), goes to `hello@eseospace.com` only, marked `[TEST]`,
and is not counted. Never test with any other address: it emails the practice.

To change the recipient, edit the relay's `SITES` entry, not this repo.

## Booking Gate (since 17 Dec 2026)

Links to the Psychology Today profile open `/book?to=psychologytoday` on this
site first (eSEOspace fleet rule: a short form before any external booking or
directory link). Config is in `src/config/booking-gate.ts`; the page is
`src/page-modules/book`.

- The profile URL stays in Sanity (`siteSettings.externalProfiles`); the footer
  rewrites practitioner-profile URLs to the gate at render time. Psychology
  Today articles, the Imago profile, the SimplePractice client portal and
  schema `sameAs` stay direct.
- `/book` asks for name, email and phone (all required), with the same
  honeypots plus a 1-second time trap. It posts to the relay with
  `form: "booking"` and `page: "/book?to=psychologytoday"`, tracks
  `inquiry_submitted` with `{ form: "booking" }` after a delivered send, then
  sends the visitor on to the profile whether or not delivery worked (4-second
  cap). The relay's `booking` template (17 Dec 2026) sends it as "Booking
  started (Psychology Today) - Name", with a note that the visitor went on to
  the profile and a follow-up is worthwhile if nothing arrives there.
- A repeat visit in the same session skips the form (`sessionStorage`
  `rp_book_details`); a delivered contact-form inquiry sets the same key.
- `<noscript>` keeps a direct link. The page is noindex and not in the sitemap.

## Field Structure

Current fields:

- First name.
- Last name.
- Email.
- Therapy type.
- Preferred format.
- City.
- Phone.
- Message.
- Hidden text honeypot (`HONEYPOT_FIELD`). It was named `company` until 18 Nov 2026,
  when Chrome autofill filling it silently dropped real inquiries.
- Hidden `botcheck` checkbox honeypot.

If fields change, update the payload mapping and keep the email message readable.

## Analytics Events

Vercel Analytics and Speed Insights are mounted through `SiteAnalytics` in
`src/app/(site)/layout.tsx`, outside Studio. Their `beforeSend` callbacks remove
URL query parameters and fragments, including contact-interest parameters.
Custom events carry event names only; do not add form contents or contact details.

Tracked events:

- `consultation_cta_click` - primary consultation CTAs.
- `workshop_home_cta_click` - "Request a place" in the home page workshop strip.
- `client_portal_click` - Client Portal links.
- `inquiry_submitted` - successful contact form delivery (`{ form: "booking" }` from the `/book` gate).
- `phone_click` - a practice phone link is activated.
- `email_click` - a practice email link is activated.
- `external_profile_click` - an external practice profile is opened.

Use `src/components/cta-link/index.tsx` for tracked internal CTAs and
`src/components/tracked-external-link/index.tsx` for tracked external links.
Keep event names stable unless analytics reporting is intentionally reset.

## eSEOspace Phone-Tap Counter

`public/eseo-calls.js` is the eSEOspace agency's fleet phone-tap counter. It is
loaded by `SiteAnalytics` (public layout only, not Studio) and sends one
anonymous beacon to `https://eseospace-leads.vercel.app/api/t` per `tel:` link
tap: page path, number tapped, and a traffic-source label (plus `utm_campaign`
when present). It only listens in the capture phase and never blocks the click.
It sets no cookies; `sessionStorage` keeps the visit's source label.

- Keep the file byte-identical to the fleet source; it is excluded from Prettier
  and ESLint for that reason.
- The collector origin is in the public `connect-src`, and eSEOspace is a
  required disclosure in the privacy notice (`npm run privacy:check`).

## Success And Error States

Success should:

- Keep the form region visually stable.
- Fade smoothly from fields to success art.
- Show an ephemeral toast near the top nav.
- Be dismissible.
- Keep a persistent, focused confirmation after the temporary toast closes.

Errors should:

- Use approved brand colors with sufficient contrast.
- Explain the action the visitor can take.
- Preserve entered fields so the visitor can correct and resubmit.

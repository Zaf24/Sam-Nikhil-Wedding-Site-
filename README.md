# Sam & Nikhil · The Wedding Weekend

A mobile-first, static guest guide for 12–13 December 2026 in Malaysia. The guest-guide PDF is the source for wedding details; the development book defines how they appear on the site.

## Run locally

Use Node.js 22.12+ (or a current Node.js 24+ release).

```sh
npm ci
npm run dev
```

Add `?now=2026-12-13T10:45` to preview Saturday/Sunday schedule states without changing the device clock. A zone-less preview time is always Malaysia time. Append a hash such as `#/e/anand/2` to open a specific card; card numbers stay stable across guide modes.

## Verify

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm run preview
```

If Chrome is already installed, set `CHROME_PATH` to its executable to use it for the browser checks. The browser suite tests the production build at a GitHub Pages-style repository path. The service worker only runs in production builds; use the preview command for local offline testing.

## Content and hosting

- Schedule, venues and story copy: `src/content/events.js`. Contact details: `src/content/contacts.js`.
- The guide has no backend, analytics or remote font dependencies. Guide preferences, activities and the offline cache stay on the guest’s device.
- Deploy the contents of `dist/` later. The default build uses relative asset paths and hash routes, so it works at a GitHub Pages project subpath without rewrites.
- When the final HTTPS URL is known, set `WEDDING_SITE_URL` when building to make the social preview image URL absolute. Generate the share QR from that same URL.
- `noindex, nofollow` asks crawlers not to index the site; it does not make the guide private. The included `robots.txt` only applies if served at the hostname root.
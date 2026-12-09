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
npx playwright install webkit
MOBILE_BROWSER=webkit npm run test:browser
npm run build
npm run preview
```

If Chrome is already installed, set `CHROME_PATH` to its executable to use it for the Chromium checks. The browser suite tests the production build at a GitHub Pages-style repository path, with Pixel or iPhone SE emulation. Check iOS motion permission, screen wake lock, and calendar imports on physical phones before release. The service worker only runs in production builds; use the preview command for local offline testing.

## Content and hosting

- Schedule, venues and story copy: `src/content/events.js`. Contact details: `src/content/contacts.js`.
- The guide has no backend, analytics or remote font dependencies. Guide preferences, activities and the offline cache stay on the guest’s device.
- Set **Settings → Pages → Source** to **GitHub Actions**. The **Deploy wedding guide** workflow runs tests and publishes `dist/` on every push to `main`, including PR merges. It can also be run manually from `main`.
- The workflow sets `WEDDING_SITE_URL` from the Pages configuration so the social preview image URL is absolute. Generate the share QR from the live URL shown in the deployment. Relative asset paths and hash routes keep the guide working at a Pages project subpath.
- `noindex, nofollow` asks crawlers not to index the site; it does not make the guide private. The included `robots.txt` only applies if served at the hostname root.
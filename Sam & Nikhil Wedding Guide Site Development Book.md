# Sam & Nikhil Wedding Guide Site: Development Book

Dec 10, 2026 · @Zaf

## Overview

The site is a mobile-first, frontend-only guide that must be live by Friday 11 Dec 2026, 8 PM, ahead of the Haldi at 9:30 AM on Saturday 12 Dec. Guests open it from a WhatsApp link or a QR code. It tells them what is happening now, where to go, what to wear, what to do, and why each ritual matters.

**Who it is for.** Friends and family at Sam and Nikhil's wedding, many of them at their first Indian wedding. Some Indian guests also do not know the Punjabi or South Indian customs. Assume a phone held in one hand at the venue, sometimes on weak signal.

**The experience in one line.** A home screen with a live now/next bar and the weekend's events. Each event opens as full-screen story cards with one or two playful interactions. A "First Indian wedding?" switch sets how much each event explains.

**Hard constraints**

- Static files only: no server, database, accounts, forms that post anywhere, or analytics.
- Any state (the switch, ticked checklists, the henna timer) lives in the guest's own browser via `localStorage`, wrapped in try/catch so a private-browsing failure never breaks the page.
- All times are Malaysia time (UTC+8). The page must show the right event whatever time zone the phone is set to.
- Every interaction is optional: the information on a card can be read without doing anything.
- No sound unless the guest turns it on. Phones are on silent at the Gurdwara.

**In scope**

- Home with now/next bar, day tabs and event list
- Story card viewer for a "Start here" deck and six event decks: Haldi, Mehendi, Chura, Sangeet, Hindu wedding, Anand Karaj (with the Doli)
- "First Indian wedding?" switch (Full guide or Essentials)
- The interactions specified in Event interactions
- Add to calendar, Open in Maps, Who to call (tap to call or WhatsApp)
- Works offline after the first visit

**Out of scope** (each would need a backend)

- RSVP, guest wishes wall, photo uploads
- Team Sam vs Team Nikhil voting, the shared conga line, any live counters shared between guests
- Passport stamps scanned at venues

## Site map

&#91;embedded content: site map · home, 7 story decks, 3 sheets\]

Home is the only page. Everything else opens over it, and the back button always returns there. The Sunday banner and deep links open a deck straight at a card.

## Tech stack and project structure

Build it as a plain static site: HTML, CSS and vanilla JavaScript modules, bundled with Vite. No framework is needed for one home screen and one story viewer, and it keeps the JavaScript small for phones on weak signal.

| Layer | Choice | Why |
| --- | --- | --- |
| Build | Vite, vanilla JS (ES modules) | Fast dev server, one-command static build |
| Styling | Plain CSS with custom properties | Each event's colour world is a set of variables |
| Animation | CSS transitions, Web Animations API, one small canvas particle module | No heavy library; GSAP only if a developer prefers it |
| Fonts | Self-hosted WOFF2, `font-display: swap` | No font requests to a third party |
| Offline | A small service worker that caches the built files and images | The site still opens on weak venue signal |
| Hosting | Any static host: Netlify, Vercel, Cloudflare Pages or GitHub Pages | Drag-and-drop or git deploy, free HTTPS |

**Folder structure**

```
/index.html
/public/manifest.webmanifest add-to-home-screen icon and name
/sw.js                       offline cache
/public/robots.txt           Disallow: /
/src/main.js                 router, boot
/src/content/events.js       schedule + every story card (single source of truth)
/src/content/contacts.js     Who to call
/src/ui/home.js              home, now/next bar, day tabs, event list
/src/ui/story.js             story viewer
/src/ui/sheets.js            First Indian wedding switch, Who to call, maps, calendar
/src/lib/time.js             Malaysia-time clock, now/next logic
/src/lib/ics.js              .ics file builder
/src/lib/fx.js               particle canvas (petals, rice, sparkles)
/src/lib/store.js            localStorage wrapper with try/catch
/src/interactions/*.js       one file per interaction, same interface
/src/styles/tokens.css       colour worlds, type, spacing, motion
/public/img/                 WebP photos and SVG illustrations
```

**Routing.** Hash routes, so any static host works with no rewrite rules: `#/` is home, `#/e/haldi` opens the Haldi deck at its cover, `#/e/haldi/4` opens card 4. The back button closes the viewer.

**Data model.** All copy lives in `events.js`, so a wording change never touches UI code.

```js
// schedule: drives the now/next bar
{ id: 'haldi', name: 'Haldi', start: '2026-12-12T09:30:00+08:00',
  end: '2026-12-12T12:00:00+08:00', venue: 'cyberview', deck: 'haldi' }
{ id: 'lunch-sat', name: 'Lunch', start: '2026-12-12T12:00:00+08:00',
  end: '2026-12-12T13:00:00+08:00', venue: 'cyberview', deck: null }

// deck: one per event
{ id: 'haldi', theme: 'haldi', title: 'Haldi',
  cards: [
    { id: 'cover', type: 'cover', depth: 'essential' },
    { id: 'gaana', type: 'text', depth: 'essential', yourJob: true,
      title: 'The red and yellow thread', body: '...' },
    { id: 'stool', type: 'interactive', depth: 'deep',
      title: 'Step up, step down', body: '...', interaction: 'stool' }
  ] }
```

Card types: `cover`, `text`, `interactive`, `checklist`. `depth` is `essential` or `deep` (see the switch in Core components). `yourJob: true` gives the card the "Your job" badge.

**Interaction interface.** Every file in `/src/interactions/` exports `mount(el, ctx)` and returns `{ destroy() }`. `ctx` carries `reducedMotion`, `store`, `fx` and `onDone()`. The viewer mounts a card's interaction when the card shows and destroys it when the guest leaves, so nothing runs off-screen.

## Design system

Each event has its own colour world, so guests know where they are in the weekend at a glance. Home uses a warm ivory base that sets off every event's colours. Everything is a CSS custom property in `tokens.css`. The viewer sets `data-theme="haldi"` (and so on) on its root, and the theme swaps the variables.

**Colour worlds**

| Theme | Background | Text | Accent | Second accent | Mood and motifs |
| --- | --- | --- | --- | --- | --- |
| Home | #FBF6EE ivory | #4A1A17 deep maroon | #E8A317 marigold | #B3121E red | Warm, welcoming; marigold garland edge |
| Haldi | #FFD95A turmeric | #4A2A00 | #F28C28 marigold orange | #D94F6A rose | Bright morning; marigolds, rose petals |
| Mehendi | #2F4A2A henna leaf | #F3EBDD | #C0693A henna stain | #E3C27A gold | Relaxed afternoon; fine henna linework |
| Chura | #F6EFE6 ivory | #3A0A0E | #B3121E bangle red | #E9DCC6 ivory bangle | Delicate; stacked bangles |
| Sangeet | #1B1740 night indigo | #F4EBD9 | #D4A64A gold | #E0567A pink | Party night; lamp glow, string lights |
| Hindu wedding | #7A1E0E deep fire | #FFF1DE | #F5A623 flame | #E9D3B0 sandalwood | Sacred and warm; flame, jasmine, rice |
| Anand Karaj | #FFF8EE warm white | #2D2A26 | #E07B00 saffron | #1E3A5F deep blue | Calm and quiet; no particles, soft light |

Every text and background pair above must pass WCAG AA (4.5:1 for body text). Check each with a contrast checker before shipping. Use the accent for buttons, progress bars and the "Your job" badge, not for body text.

**Typography**

- Display: Fraunces (Google Fonts), 600, for event names and card titles. Card title 28px, cover title 40px, line height 1.1.
- Body: DM Sans, 400 and 500. Body 17px, line height 1.5, never below 15px on a card.
- Times and labels: DM Sans 500, 13px, letter spacing 0.02em.
- Sentence case for everything except names (Haldi, Anand Karaj).

**Spacing and shape**

- 8px grid. Card padding 24px; 20px below 360px wide.
- Corner radius 16px for cards and sheets, 999px for pills and buttons.
- Tap targets at least 44 x 44px.
- Illustrations are flat SVG "cut paper" shapes in the theme colours: marigold, diya lamp, bangle, henna hand, fire, cupped hands. No stock photos.

**Motion rules**

| Token | Value | Use |
| --- | --- | --- |
| `--dur-quick` | 150ms | Button press, tick |
| `--dur-base` | 300ms | Card change inside a deck |
| `--dur-slow` | 600ms | 3D cube turn between decks, cover reveal |
| `--ease-out` | cubic-bezier(0.2, 0.8, 0.2, 1) | Things arriving |
| `--ease-spring` | cubic-bezier(0.34, 1.56, 0.64, 1) | Bangles landing, stool bounce |

- Motion explains or rewards; it never blocks reading.
- Particle bursts last at most 3.5 seconds and never cover a button.
- No flashing faster than three times a second (photosensitivity), including the first-dance glow.
- With `prefers-reduced-motion: reduce`: no particles, no 3D turns, no parallax. Use 200ms crossfades, and show the end state of each animation.

## Core components

Three components carry the whole site: the home screen with its now/next bar, the "First Indian wedding?" switch, and the story viewer. Build them first; every event deck is content poured into them.

### Home screen

Top to bottom:

1. Header: "S & N" monogram, the line "Two days, two cultures, a lot of food and even more dancing.", and the mode pill (Full guide or Essentials) that reopens the switch.
2. Now/next bar: sticky at the bottom of the screen on every page, including inside the viewer (see below).
3. Sunday banner: from Sun 13 Dec 8:30 AM to 12:30 PM, a card reading "Heading to the Gurdwara? Check what to wear" opens the Anand Karaj checklist card.
4. "Start here" card that opens the Start here deck. It stays above the day tabs so guests can revisit it.
5. Day tabs: Saturday 12 Dec and Sunday 13 Dec. Default to the current day during the weekend, else Saturday.
6. Event list: one row per event, styled like a track list. Each row shows a number, the event name, time range, short venue name, a one-line description and a colour chip in the event's theme. Lunch and breakfast appear as quiet rows with no deck. Tapping an event row opens its deck at the cover.
7. Footer links: Who to call, Add the weekend to your calendar.

Event rows in order: Saturday: Haldi, Lunch, Mehendi, Chura, Sangeet. Sunday: Hindu wedding, Breakfast, Anand Karaj, Lunch.

### Now/next bar

One bar, four states, worked out from the schedule in `events.js` and the current time in Malaysia (UTC+8). Compare timestamps in UTC: every schedule entry carries its +08:00 offset, so the phone's own time zone does not matter.

| State | When | Shows |
| --- | --- | --- |
| Before | Before Sat 9:30 AM | "Haldi starts in 1d 4h" + Open in Maps |
| Now | During any entry | "Now: Mehendi" + progress line + "Next: Chura at 3:30 PM" + Open in Maps |
| Gap | Between entries | "Next: Sangeet at 6:00 PM, in 2h 10m" + Open in Maps |
| After | After Sun 2:00 PM | "Thank you for celebrating with us" |

- Update every 30 seconds, and again on `visibilitychange` when the guest returns to the tab.
- Tapping the bar opens the current or next event's deck.
- For the Hindu wedding, the Before/Gap copy reads "Seated by 7:15 AM".
- Testing: `?now=2026-12-13T10:45` in the URL (read as Malaysia time) overrides the clock. Ignore it in production builds, or leave it in; it is harmless.

### "First Indian wedding?" switch

- First visit: a bottom sheet asks "Is this your first Indian wedding?" with two buttons: "Yes, explain everything" (Full guide) and "I know the basics" (Essentials). Closing the sheet without choosing means Full guide.
- Store the choice in `localStorage` as `sn_mode`. The mode pill in the header reopens the sheet at any time.
- Full guide shows every card. Essentials shows only cards tagged `essential`: the cover, what you will see, what you do, and a one-line why.
- Changing the mode inside a deck keeps the guest on the same card if it survives the filter, else the nearest essential card before it. Progress segments redraw.
- Essentials still offers "Show more about this" at the end of each deck, which opens that one deck in Full guide.

### Story viewer

Full-screen card decks, like Instagram Stories, but with no auto-advance: guests read at their own pace.

**Layout of a card**

- Top: segmented progress bar (one segment per visible card), event name, close button (X).
- Middle: illustration or interaction area, then title and body text.
- "Your job" cards carry an accent badge reading "Your job" above the title.
- Bottom: the now/next bar.
- Cover cards: event name, day and time, venue with Open in Maps and Add to calendar buttons, dress code, and a one-line summary.

**Gestures and controls**

| Input | Action |
| --- | --- |
| Tap right two-thirds | Next card |
| Tap left third | Previous card |
| Swipe left or right | Next or previous deck, in weekend order, with a 3D cube turn |
| Swipe down, X, Esc or back button | Close to home |
| Arrow keys | Previous or next card |
| Press and hold | Hide the interface chrome so the card can be read cleanly |

- Last card of a deck: tapping right moves to the next deck's cover with the cube turn. The last deck ends on a "Back to the weekend" card.
- Interactive areas swallow taps and drags, so playing never skips a card. An interactive card shows visible "Back" and "Next" buttons under the interaction area.
- Remember the last card per deck in `sessionStorage`, so reopening a deck resumes where the guest was.
- Deep links: `#/e/<deck>/<card number>` opens that card directly. Use it for the Sunday banner and the QR code on the Gurdwara sign, if there is one.

**The 3D cube turn.** Between decks, the outgoing and incoming cards are two faces of a cube: `perspective: 1200px` on the stage, faces rotated with `rotateY(±90deg)` around a `transform-origin` at the shared edge, 600ms with `--ease-out`. The drag follows the finger, and releasing past 35% of the width completes the turn, otherwise it snaps back. With reduced motion, use a crossfade.

**Accessibility.** The viewer is `role="dialog"` with `aria-modal="true"` and traps focus. Announce "Haldi, card 3 of 7" through an `aria-live="polite"` region on each change. Offer visually hidden Previous and Next buttons as the first focusable elements, and return focus to the event row on close.

## Event interactions

Thirteen small interactions, each living on one card and built on the shared interface (`mount` / `destroy`). Every one has a button fallback and a reduced-motion version, and the card's text still makes sense if the guest skips it. Effects that throw particles all use the one canvas module in `fx.js`: `fx.burst({ kinds: ['marigold','rose','rice'], count, origin, duration })`.

### Haldi

**1. Feed the sweet** (card: Why does everyone keep feeding the groom and bride sweets?)

- Shows illustrated Sam and Nikhil, and a laddoo on a plate. The guest drags the laddoo to either mouth; the mouth opens as it gets close.
- On drop: a small burst of gold sugar sparkles and the line "Wishing you a sweet life ahead".
- Build: Pointer Events with `touch-action: none` on the drag area; hit-test against each mouth's circle.
- Fallback: a "Feed a sweet" button plays the same move automatically.
- Done when: works with a finger and a mouse, and can be repeated.

**2. Step up, step down** (card: the stool ritual)

- An illustrated figure stands beside a stool, with a counter reading "0 of 7" (Sam's count).
- Each tap makes the figure step up or down with a springy bounce (`--ease-spring`, 300ms) and adds 1.
- At 7: a shower of marigold and rose petals, then the text "Then: a shower of marigold and rose petals, and the dance floor opens."
- Fallback: the button is the interaction. Reduced motion: the counter only, then a static petal illustration.
- Content: waiting on the couple's line about what this means (see Open items).

### Mehendi

**3. Henna stain timer** (card: Pro tip)

- Asks "When did you get your henna?" with a time picker. The default is now, clamped to Sat 1:00 PM to 3:30 PM.
- An illustrated henna hand shows the stain colour for that moment. It runs from orange (#E58A3A) at application to deep red-brown (#5C1F0E) about 24 hours later, eased so most of the change happens overnight.
- Text under it: "Leave the paste on as long as you can. Darkest by tomorrow morning, just in time for the weddings." Then the legend line: the darker the stain, the deeper the love.
- Store the time in `localStorage` (`sn_henna_at`); returning guests see their hand's current colour.
- Done when: the colour is right at 0, 12 and 24 hours, and a page reload keeps the time.

**4. Find the hidden name** (card after Pro tip, deep-dive)

- A detailed henna pattern (SVG) hides the word "Nikhil" in its linework.
- The guest taps where they think it is. A correct tap within 28px makes the name glow gold, with a small sparkle burst. Each wrong tap leaves a faint ripple.
- After 30 seconds, a "Hint" button highlights the right quarter; "Show me" reveals it.
- Content: confirm with Sam whether the tradition is part of her henna. If not, hide a heart instead and change the copy (see Open items).

### Chura

**5. Stack the bangles** (card: Sam's chura moment)

- A wrist sits at the bottom of the card, with a tray of red and ivory bangles above it.
- The guest drags each bangle onto the wrist. It lands as a 3D ring: an ellipse drawn with CSS `rotateX(70deg)` on a bordered circle, with a short spring wobble. Bangles stack upward, alternating red and ivory.
- After 8 bangles: the line "Sam's siblings slip them on her wrists."
- Sound: an optional soft clink, off by default; a speaker icon on the card turns it on.
- Fallback: an "Add a bangle" button. Reduced motion: no wobble.

### Sangeet

**6. Your phone becomes a lamp** (card: The Jaggo)

- A "Light your lamp" button turns the whole screen into a warm, flickering flame for holding up during the Jaggo.
- Build: a full-screen layer with layered radial gradients in flame colours, its scale and brightness nudged by a smooth noise function about 8 times a second. No hard flashes.
- Use the Screen Wake Lock API (`navigator.wakeLock.request('screen')`) where supported, so the screen stays on; release it on exit.
- A one-line hint: "Turn your brightness up." Tap anywhere to put the lamp out.
- Reduced motion: a steady glow, no flicker.

**7. First-dance glow** (card: What's on the menu)

- A "Glow for the first dance" button fills the screen with a slow breathing glow that moves between gold (#D4A64A) and pink (#E0567A). One breath lasts 4 seconds.
- Same wake lock and exit as the lamp. Never faster than one cycle every 2 seconds.

### Hindu wedding

**8. Nine rounds of fire** (card: Why walk around a fire?)

- A flame sits at the centre of a dashed circle. Two dots (S and N) walk around it as the guest drags a slider from 0 to 9 rounds.
- Rounds 1 to 3: the dots walk apart, as two individuals. Rounds 4 to 6: they walk close together as a married couple. Rounds 7 to 9: together, and the five-element wheel (interaction 10) lights up under the circle.
- Three phase pills above the circle highlight the current phase; the caption changes with it. A counter reads "Round 4 of 9".
- Geometry: an SVG with viewBox 300 x 250 and the circle at (150, 120), radius 88. The angle is rounds x 2π, starting at the top and going clockwise. N trails S by 0.55 radians in rounds 1 to 3 and by 0.16 radians from round 4. A 3px flame-coloured arc traces the current round.
- Reduced motion: the slider snaps to whole rounds, with no trail animation.

**9. Shake to throw rice** (card: The big moment: the thali)

- A "Get ready" button asks for motion permission. On iOS, `DeviceMotionEvent.requestPermission()` must be called from that tap. Then shaking the phone (acceleration over about 15 m/s², at most once every 700ms) throws a burst of flowers and yellow rice up the screen.
- `navigator.vibrate(30)` on each throw where supported (Android).
- Fallback, always visible: a "Throw" button. Permission refused or no sensor: the button alone.
- Copy under it: "You'll be handed flowers and yellow rice before the ceremony. When the thali is tied, shower us with them. That's your blessing!"

**10. Five-element wheel** (deep-dive card after the thali, and inside interaction 8)

- Five segments: earth, water, fire, air and space. Each has a simple icon and lights in turn, 1.2 seconds apart; a tap on a segment lights it.
- Text: "Rounds 7 to 9: after Sam's dad places her hand in Nikhil's, we make our vows before the five elements."

### Anand Karaj

**11. Ready for the Gurdwara** (checklist card)

- Six items: head covered, shoes off at the door, shoulders and knees covered, ready to sit on the floor, no alcohol or tobacco, phone on silent.
- Each tap ticks the item with a short draw-on check (150ms). All six ticked: the card calms to "You're all set" with a soft saffron glow.
- Ticks persist in `localStorage` (`sn_gurdwara`), so a guest can tick at the hotel and check again at the door.
- No particles here: this deck stays quiet.

**12. Cupped hands** (card: A sweet ending)

- Two illustrated open hands. A tap brings them together into a cup, and a small portion of Karah Prasad settles into them.
- Text: "Hold out both hands, cupped together, to receive it."
- Reduced motion: shows the cupped end state.

**13. Pass the tissues** (card: Tissues ready: the Doli)

- A tissue box. Each tap pulls a tissue up and out with a small float.
- A counter for this guest only ("You've passed 3 tissues") is kept in `localStorage`. There is no shared total, because there is no backend.

## Utilities

The practical tools sit on every cover card and in the footer, and all of them work without a server.

**Add to calendar**

- `ics.js` builds an .ics file in the browser (a `Blob` with type `text/calendar`) and downloads it. Times are written in UTC (`DTSTART:20261212T013000Z` for 9:30 AM Malaysia time), so every calendar app shows them correctly.
- One file per event from its cover card, plus "Add the whole weekend", which puts all nine schedule entries in one file.
- Each event's description carries the dress code and the site link. LOCATION holds the venue name and address.
- Also offer a Google Calendar link (`https://calendar.google.com/calendar/render?action=TEMPLATE&text=...&dates=...&location=...`) for Android users whose phones do not open .ics files well.

**Open in Maps**

| Venue key | Name shown | Address shown | Used by |
| --- | --- | --- | --- |
| `cyberview` | Cyberview resorts (exact name to confirm) | To confirm | Haldi, lunch, Mehendi, Chura, Sangeet, Hindu wedding, breakfast |
| `gurdwara` | Darbar Sri Guru Granth Sahib Ji | No 10 Lorong 51A/227B, Section 51A, 46100 Petaling Jaya, Selangor | Anand Karaj, Sunday lunch, Doli |

- Link to Google Maps with `https://www.google.com/maps/search/?api=1&query=<URL-encoded name and address>`. If the couple sends a pinned Google Maps link, use that instead; it is more exact.
- Add a "Waze" link beside it (`https://waze.com/ul?q=<encoded address>`); many drivers in Malaysia use Waze.
- Put a "Copy address" button under the Gurdwara address.

**Who to call**

A bottom sheet opened from the footer and the Start here deck. Each row has a call button (`tel:`) and a WhatsApp button (`https://wa.me/<number without + or spaces>`).

| Name | Role | Number |
| --- | --- | --- |
| Venkat | Groomsman | +65 8711 9934 |
| Hashwin | Bridesmaid | +65 9004 2122 |
| Sreenivasan | Nikhil's dad | +65 9145 4392 |
| Charanpal Singh | Samreen's dad | +65 9015 9698 |

**Privacy**

- The site lists personal phone numbers, so keep it out of search engines: `<meta name="robots" content="noindex, nofollow">` on every page, plus `robots.txt` with `Disallow: /`.
- No analytics, trackers, cookies or third-party embeds. Self-host the fonts so opening the guide does not make any third-party requests.
- Share it only by link and QR code.

**Offline and home screen**

- The service worker caches the built HTML, CSS, JS, fonts and in-guide images on the first visit (cache-first, with a version generated from the build). The separate social-preview image is not needed offline. The site then opens and works without signal.
- `manifest.webmanifest` gives an icon (the S & N monogram on ivory), the name "Sam & Nikhil", `display: standalone` and the home theme colour, so guests can add it to their home screen.
- Show a small "Saved for offline" toast after the first full cache.

**QR code and link preview**

- Generate the QR code from the final URL, with no link shortener, and print the URL in small type under it as a fallback.
- Set Open Graph tags (`og:title` "Sam & Nikhil's wedding: what to expect", `og:description`, and a 1200 x 630 `og:image` with a couple photo) so the WhatsApp preview looks good.

## Accessibility and performance

The site must open fast on a mid-range phone with weak signal and work for guests who use larger text, screen readers or reduced motion.

**Performance budget**

| Measure | Budget |
| --- | --- |
| First load, home screen (HTML + CSS + JS + fonts + images above the fold) | Under 400 KB |
| JavaScript, gzipped, all of it | Under 80 KB |
| Any single photo (WebP, 1200px longest side) | Under 150 KB |
| Largest Contentful Paint on throttled 4G (Lighthouse mobile) | Under 2.5 s |
| Lighthouse mobile scores: Performance and Accessibility | 90 or more each |

- Prioritize the opening photo in the home carousel; lazy-load the others. Guests can swipe or use the previous and next buttons. Event covers use inline illustrations. Load each interaction's code and styles when its card opens.
- The particle canvas caps at 120 particles and stops its animation frame loop when empty.
- Inline the SVG illustrations, or keep each under 15 KB.

**Accessibility**

- Body text contrast at least 4.5:1 in every theme; large titles at least 3:1.
- Respect `prefers-reduced-motion` everywhere, as set out in Design system.
- Every interaction has a plain button that does the same thing. Drag-only or shake-only is never the only way in.
- Text scales with the phone's font size (rem units); test at 200% zoom. Cards scroll inside if text overflows; nothing is cut off.
- Images carry alt text; decorative SVG gets `aria-hidden="true"`.
- The story viewer follows the dialog rules in Core components.
- Sound is off by default and never autoplays.

## Content script

Every card in every deck, in order, taken from the couple's guest guide and written in their voice ("we", "us"). E marks an Essentials card, shown in both modes; D marks a deep-dive card, shown only in Full guide. Copy this into `events.js` as written; open questions are marked \[to confirm\].

### Start here

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | What to expect at Sam & Nikhil's wedding | E | Two days, two cultures, a lot of food and even more dancing. Here's your cheat sheet so you know what's happening (and why) at every event. | Cover with couple photo |
| 2 | Welcome | E | Over two days, 12 and 13 December 2026, we are celebrating our marriage with two families and two sets of traditions: Sam's Punjabi side and Nikhil's South Indian side. No one expects you to know any of this. If you're not sure what to do, copy the people around you, smile and enjoy the food. | Opens the "First Indian wedding?" sheet if not yet answered |
| 3 | Why are there so many events? | D | A traditional Indian wedding unfolds over several days, and each event has its own job. Some get the couple ready and blessed (Haldi), some are for fun and adornment (Mehendi), one is a night of music (Sangeet), and then there are the religious ceremonies themselves. |  |
| 4 | Why are there two wedding ceremonies? | E | We come from two traditions and wanted to honour both equally. The morning ceremony follows Nikhil's family's South Indian Hindu customs. The late-morning ceremony is a Sikh wedding at a Gurdwara (Sikh temple), following Sam's family's customs. Neither replaces the other. Together, they are our wedding. |  |
| 5 | Wait, aren't you already married? | D | Legally, yes. We registered our marriage (our ROM, Registration of Marriage) on 20 November 2026. For our families, though, the religious and cultural ceremonies on 13 December are the wedding. That's why the Sangeet has a cake cutting, a champagne toast and a first dance: we're already husband and wife, so we're celebrating that too. |  |
| 6 | Do I need to do anything? | E | Mostly, just be there. A few moments invite you to join in: showering petals, tying a thread, giving blessings. Look for the "Your job" cards, and someone will usually hand you whatever you need. |  |
| 7 | Who to look for | E | Any burning questions? Find Venkat (groomsman), Hashwin (bridesmaid), Sreenivasan (Nikhil's dad) or Charanpal Singh (Samreen's dad). | Who to call buttons |

### Haldi

Sat 12 Dec, 9:30 AM to 12:00 PM, Cyberview resorts. Lunch follows, 12:00 to 1:00 PM.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Haldi | E | Dress code: anything you don't mind turning yellow. | Cover: time, venue, Maps, calendar |
| 2 | So what is a Haldi? | E | Haldi means turmeric. Before the wedding, our families and friends cover us in it as a blessing for the big day. Think of it as a pre-wedding glow-up, with a lot of laughing. |  |
| 3 | The red and yellow thread | E, Your job | That's the gaana. Our mums tie it on our wrists at the start, for protection and good luck, and it stays on until after the wedding. Want one too? Grab a thread and tie it on a friend. |  |
| 4 | Turmeric and yogurt... on purpose? | D | Yes! Turmeric is considered lucky and is linked with purity and blessings in Indian culture, and it's said to give the couple a glow. The yogurt goes in our hair and the turmeric is dabbed on our faces. Our mums go first, then everyone else gets a turn. |  |
| 5 | Why does everyone keep feeding us sweets? | E, Your job | After each person blesses us, they pop a little sweet in our mouths. It's a classic Indian way of wishing someone a sweet life ahead. Expect to see it a lot this weekend. | 1. Feed the sweet |
| 6 | Step up, step down | D | Near the end, we each step up and down a stool five or seven times (Sam's going for seven). \[to confirm: one line on what this means in the couple's families\] | 2. Step up, step down |
| 7 | Then: petals and dancing | E | A shower of marigold and rose petals, and the dance floor opens. | Petal burst on arrival |

### Mehendi

Sat 12 Dec, 1:00 PM to 3:30 PM, Cyberview resorts.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Mehendi | E | The chilled-out afternoon: henna, games, food stalls and a live caricature artist. | Cover |
| 2 | Henna 101 | E, Your job | Mehendi is henna: a plant paste drawn on the hands in fine patterns that leaves a reddish-brown stain for a week or two. Our henna artists are there for you too, so get yours done! |  |
| 3 | Pro tip | E | Leave the paste on as long as you can and don't wash it off straight away. The colour gets darker overnight. (Legend says the darker the stain, the deeper the love.) | 3. Henna stain timer |
| 4 | Find the hidden name | D | \[to confirm with Sam\] | 4. Find the hidden name |
| 5 | Pick a side: bride vs groom | E, Your job | The afternoon is full of games, and the two families go head to head. It's the best way to meet everyone before the wedding. If you get picked, say yes! |  |

### Chura

Sat 12 Dec, 3:30 PM to 4:00 PM, Cyberview resorts.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Sam's chura moment | E | A short, special moment at the end of the Mehendi. | Cover |
| 2 | What is the chura? | E | The chura is a set of red and ivory bangles that a Punjabi bride wears for her wedding. Sam's siblings slip them on her wrists. | 5. Stack the bangles |
| 3 | Milk, rose petals and red | D | Traditionally the bangles are purified in milk and rose petals first. Red stands for good luck, and a new bride usually keeps her chura on for weeks after the wedding. |  |

### Sangeet

Sat 12 Dec, 6:00 PM to 11:30 PM, Cyberview resorts. Please be in your seat by about 6:20 PM.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Sangeet | E | The big party. Sangeet means "music", and there will be plenty of it. | Cover; theme switches to night |
| 2 | Heads up: we start early! | E, Your job | The night opens at 6:00 PM with traditional Punjabi folk songs, so come on time. Please be in your seat by about 6:20 PM. | Countdown to 6:20 PM on the day |
| 3 | What's on the menu (besides dinner) | E | Our grand entrance. A sneak peek from our ROM. Cake, champagne and our first dance. Dance performances from both families. Games. Dances from the bridesmaids and groomsmen. | 7. First-dance glow |
| 4 | Wait, a cake and champagne at an Indian wedding? | D | We're already legally married, so we're celebrating that too. Think of it as a reception and a Sangeet rolled into one. |  |
| 5 | The Jaggo: Punjab's original wedding invite | E | "Jaggo" means "wake up". Back in the day, the family would carry a lamp-lit pot through the village at night, singing and dancing to wake up the neighbours and announce the wedding. Ours kicks off the last part of the night. | 6. Your phone becomes a lamp |
| 6 | All aboard the train | E, Your job | Right after the Jaggo, the "train" song starts and everyone joins one long, dancing line that snakes onto the dance floor. That's when the dance floor is officially open. No dance skills needed. | Line of figures marches across the card (CSS only) |

### Hindu wedding

Sun 13 Dec, guests seated by 7:15 AM, until 8:30 AM, Cyberview resorts. Breakfast follows, 8:30 to 9:30 AM.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Hindu wedding | E | An early start, a sacred fire and nine rounds. Breakfast is waiting at the end, we promise. | Cover; "Seated by 7:15 AM" in large type |
| 2 | Here comes the bride (twice!) | D | Sam walks in with her bridesmaids, then leaves with Nikhil's sisters to change into the Manthrakodi (also called the Muhurtham saree), the traditional wedding saree. She comes back to the mandapam (the wedding stage) wearing it. |  |
| 3 | A warm welcome for the groom | D | Sam's brother welcomes Nikhil to the mandapam and applies chandanam (sandalwood paste), a sign of respect, blessing and purity. |  |
| 4 | The protective thread | D | In Kaapu Kattuthal, an elder ties a sacred thread on each of our wrists to protect us from negativity and the evil eye as we get ready for the biggest moment. It comes off once the thali is tied. |  |
| 5 | Why walk around a fire? | E | The sacred fire, Agni, is the divine witness to the marriage. We walk around it nine times in total, in three sets. Rounds 1 to 3: we walk separately, as two individuals. Rounds 4 to 6: after the thali is tied, we walk together as a married couple. Rounds 7 to 9: after Sam's dad places her hand in Nikhil's, we make our vows before the five elements (earth, water, fire, air and space). | 8. Nine rounds of fire |
| 6 | The big moment: the thali | E, Your job | Nikhil ties the thali, a sacred necklace, around Sam's neck, with his sister's help. This is the moment we're married, a bit like exchanging rings. You'll be handed flowers and yellow rice before the ceremony. When the thali is tied, shower us with them. That's your blessing! | 9. Shake to throw rice |
| 7 | The five elements | D | Our final vows are made before earth, water, fire, air and space. | 10. Five-element wheel |
| 8 | One last thing | E | We finish by seeking blessings from Nikhil's aunties and the elders of both families. Then it's breakfast and photos. |  |

### Anand Karaj (Sikh wedding)

Sun 13 Dec, \[to confirm: 11:00 AM or around 11:30 AM\] to 12:30 PM, Darbar Sri Guru Granth Sahib Ji, No 10 Lorong 51A/227B, Section 51A, 46100 PJ, Selangor. Lunch follows at the Gurdwara, 12:30 to 2:00 PM, then the Doli.

| # | Card | Tag | Copy | Interaction |
| --- | --- | --- | --- | --- |
| 1 | Anand Karaj | E | Anand Karaj means "blissful union". It takes place at the Gurdwara (Sikh temple), and it's calm, musical and beautiful. | Cover; Maps and Waze prominent |
| 2 | Gurdwara checklist | E, Your job | Cover your head (a scarf, dupatta or large handkerchief; caps don't count). Shoes off at the door. Shoulders and knees covered, in something comfy for sitting cross-legged. Sit on the floor, like everyone else. No alcohol or tobacco on the grounds. Phone on silent. | 11. Ready for the Gurdwara |
| 3 | First, the families meet | D | At the Milni ("meeting"), Sam's family welcomes Nikhil's wedding party. Relatives from each side greet their opposite number with a garland. |  |
| 4 | One scarf, two people | D | Sam's dad hands the palla (for us, Nikhil's shawl) to Nikhil, who places the other end in Sam's hand. It's a symbol of his blessing, and it links us for what comes next. |  |
| 5 | Four hymns, four rounds | E | The heart of the ceremony is the Laavan: four hymns written by Guru Ram Das, the fourth Sikh Guru. As each one is sung, we walk around the Guru Granth Sahib (the Sikh holy scripture) holding the palla. After the fourth round, we're married! | Four dots fill one by one; scripture shown only as a soft canopy of light, never drawn |
| 6 | A sweet ending | E, Your job | Everyone is offered Karah Prasad, a blessed sweet made of flour, sugar and ghee. Hold out both hands, cupped together, to receive it. | 12. Cupped hands |
| 7 | Tissues ready: the Doli | E | After lunch, the Doli is the bride's farewell to her family. It's when a bride traditionally leaves home for her new one, so it can get emotional. Then we drive off together. | 13. Pass the tissues |
| 8 | Back to the weekend | E | Thank you for celebrating with us. | Button back to home |

## Open items to confirm with Sam and Nikhil

Nine answers are needed from the couple, ideally by Thursday evening. Each has a default, so building never stops.

| Item | Where it shows | Default if no answer by Friday noon |
| --- | --- | --- |
| One line on what the stool ritual means in their families | Haldi card 6 | Ship the card without the line |
| Sikh wedding start: 11:00 AM (timeline) or around 11:30 AM (event page, at-a-glance table) | Anand Karaj cover, now/next bar, calendar | "Arrive by 11:00 AM, ceremony around 11:30 AM"; calendar entry starts 11:00 AM |
| Does the Haldi use oil? The at-a-glance table mentions oil, the Haldi page does not | Home event row one-liner | Leave oil out |
| Spelling: Chura or Churra | Everywhere | Chura |
| Exact venue name and a pinned map link for "Cyberview resorts" | Maps links, calendar location | Use the name as given in a Maps search |
| Is "Nikhil" hidden in Sam's henna? | Mehendi card 4 | Hide a small heart instead; title "Find the hidden heart" |
| Photos: one cover photo per event and one for Start here, plus consent to use them | Cover cards, link preview | Illustrations only on covers |
| OK to show the four contact numbers on the site? | Who to call | Show them, as the printed guide already does |
| Final site address (domain or host URL) | QR code, link preview, calendar descriptions | The static host's default URL |

## Build plan and test checklist

The site freezes at 8 PM on Friday 11 Dec, with a full-text preview live by Thursday 6 PM so the couple can check the copy. If time runs short, cut from the bottom of the priority list, never from the core.

**Timeline**

1. Thu 10 Dec, 9 AM to 1 PM. Foundations: scaffold, `tokens.css`, all copy in `events.js`, home screen, now/next bar with the `?now=` override.
2. Thu 1 PM to 6 PM. Story viewer with gestures and cube turn, the "First Indian wedding?" switch, cover cards, calendar, maps, Who to call. Deploy a preview and send the link to the couple.
3. Thu 7 PM to 11 PM. Must-have interactions (tier 2 below).
4. Fri 11 Dec, 9 AM to 1 PM. Remaining interactions in tier order. Apply the couple's answers from Open items.
5. Fri 1 PM to 5 PM. Service worker, manifest, accessibility pass, performance pass, device testing.
6. Fri 5 PM to 8 PM. Fixes, final deploy, QR code, link sent to the couple. After 8 PM, copy fixes only.
7. Sat and Sun. One person on call: a time or venue change is an edit to `events.js` and a redeploy, about 5 minutes.

**Priority**

| Tier | What | If short of time |
| --- | --- | --- |
| 1. Core | Home, now/next bar, story viewer, the switch, all copy, calendar, maps, Who to call, noindex | Never cut |
| 2. Must-have interactions | 11 Gurdwara checklist, 8 Nine rounds of fire, 9 Shake to throw rice, 6 Phone lamp, 3 Henna stain timer | Ship with the button fallbacks only |
| 3. Delight | 1 Feed the sweet, 5 Stack the bangles, 2 Step up step down, 12 Cupped hands, 13 Pass the tissues | Replace with a static illustration |
| 4. Extras | 7 First-dance glow, 10 Five-element wheel, 4 Find the hidden name, cube turn between decks | Cut; use a crossfade for the turn |

**Test checklist**

- [ ] iPhone Safari (iOS 17 or later) and Android Chrome: every deck opens, swipes and closes
- [ ] Now/next bar correct at `?now=` values: 2026-12-11T20:00, 2026-12-12T10:00, 2026-12-12T16:30, 2026-12-12T23:00, 2026-12-13T07:00, 2026-12-13T10:45, 2026-12-13T15:00
- [ ] Phone set to another time zone (for example London): now/next still shows Malaysia-time events correctly
- [ ] Switch: Essentials hides every D card; changing modes mid-deck keeps a sensible card; the choice survives a reload
- [ ] Every .ics file imports into Apple Calendar and Google Calendar at the right local time
- [ ] Maps and Waze links open the right place; Copy address works
- [ ] Call and WhatsApp buttons open with the right number
- [ ] Shake works on iPhone after the permission prompt; the Throw button works when permission is refused
- [ ] Lamp and glow keep the screen awake and exit with a tap
- [ ] Reduced motion on (iOS: Settings, Accessibility, Motion): no particles, no 3D, every card readable
- [ ] Text size at its largest: nothing cut off
- [ ] Airplane mode after one visit: the site opens and every deck works
- [ ] Lighthouse mobile: Performance and Accessibility 90 or more
- [ ] WhatsApp link preview shows the title and image
- [ ] Page source has `noindex`; `robots.txt` blocks all
- [ ] The couple has read every card and signed off

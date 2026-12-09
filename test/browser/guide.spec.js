import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { decks } from '../../src/content/events.js';

const sunday = '?now=2026-12-13T10:45';
const saturday = '?now=2026-12-12T10:00';
const dialog = page => page.locator('#story');
const cardTitle = page => dialog(page).locator('.story-scroll:not(.story-outgoing) article h2');
const next = page => dialog(page).locator('.story-nav button[data-action=next]');

async function enter(page, url = saturday, mode = 'Yes, explain everything') {
  await page.goto(url);
  const choice = page.locator('#sheet').getByRole('button', { name: mode });
  if (await choice.isVisible()) await choice.click();
}

async function swipe(cdp, x, y, dx, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8 }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('the home carousel shows all five photos in a stationary frame, even offline', async ({ context, page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await enter(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();

  const carousel = page.getByRole('figure', { name: 'A weekend to remember' });
  const frame = carousel.locator('.photo-slides');
  await page.evaluate(() => document.fonts.ready);
  const geometry = () => frame.evaluate(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y: y + scrollY, width, height };
  });
  const initial = await geometry();
  const checkPhoto = async (index, name) => {
    await expect(carousel.getByRole('status')).toHaveText(`Photo ${index} of 5`);
    const photo = carousel.getByRole('img', { name, exact: true });
    await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    expect(await geometry()).toEqual(initial);
    expect((await photo.boundingBox()).x).toBeCloseTo(initial.x, 0);
  };
  const names = [
    'Sam and Nikhil smiling at each other',
    'Sam and Nikhil standing in front of a wall of flowers',
    'Sam and Nikhil looking at each other beneath a tree',
    'Sam and Nikhil beneath a wedding veil',
    'Sam and Nikhil dressed up together in a doorway at night',
  ];
  await checkPhoto(1, names[0]);
  for (const [index, name] of names.slice(1).entries()) {
    await carousel.getByRole('button', { name: 'Next photo' }).click();
    await checkPhoto(index + 2, name);
  }
  await carousel.getByRole('button', { name: 'Next photo' }).click();
  await checkPhoto(1, names[0]);
  await carousel.getByRole('button', { name: 'Previous photo' }).click();
  await checkPhoto(5, names[4]);
  await frame.press('ArrowLeft');
  await checkPhoto(4, names[3]);
});

test('the carousel snaps to the next photo after a finger swipe', async ({ browserName, context, page }) => {
  test.skip(browserName !== 'chromium', 'Native touch input in this test uses Chromium CDP.');
  await enter(page);
  const frame = page.getByRole('group', { name: 'Wedding photos' });
  await frame.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await frame.boundingBox();
  const cdp = await context.newCDPSession(page);
  await swipe(cdp, x + width * .85, y + height / 2, -width * .7, 0);
  await expect(page.getByRole('figure').getByRole('status')).toHaveText('Photo 2 of 5');
});

test('Start here stays above the day tabs and reopens at the last card', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sn_started', 'true'));
  await enter(page);
  const start = page.getByRole('main').getByRole('button', { name: /Start here/ });
  await start.click();
  await expect(cardTitle(page)).toHaveText(/What to expect/);
  await next(page).click();
  await expect(cardTitle(page)).toHaveText('Welcome');
  await dialog(page).getByRole('button', { name: 'Close story' }).click();
  await expect(start).toBeFocused();
  await page.reload();
  await start.click();
  await expect(cardTitle(page)).toHaveText('Welcome');
});

test('Sunday preview uses Malaysia time in London and the checklist persists', async ({ browserName, context, page }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await enter(page, sunday);
  await expect(page.getByRole('tab', { name: /Sunday/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#day-panel li')).toHaveCount(4);
  await expect(page.locator('.live-dock')).toContainText('Next: Anand Karaj');
  await expect(page.locator('.live-dock')).toContainText('11:00 AM · in 15m');
  const banner = page.getByRole('button', { name: /Check what to wear/ });
  await banner.click();
  await expect(page).toHaveURL(/#\/e\/anand\/2$/);
  const checks = dialog(page).getByRole('checkbox');
  await expect(checks).toHaveCount(6);
  for (const check of await checks.all()) await check.check();
  await expect(dialog(page).getByText('You’re all set')).toBeVisible();
  await page.reload();
  for (const check of await checks.all()) await expect(check).toBeChecked();
  await page.goBack();
  await expect(dialog(page)).not.toBeVisible();

  await page.locator('.event-grid[data-deck=anand]').click();
  await expect(cardTitle(page)).toHaveText('Gurdwara checklist');
  await dialog(page).locator('.story-nav button[data-action=prev]').click();
  await expect(cardTitle(page)).toHaveText('Anand Karaj');
  await expect(dialog(page).getByText(/Arrive by 11:00 AM, ceremony around 11:30 AM/)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Maps & Waze' }).click();
  const sheet = page.locator('#sheet');
  await expect(sheet.getByRole('link', { name: 'Google Maps' })).toHaveAttribute('href', /Petaling%20Jaya/);
  await expect(sheet.getByRole('link', { name: 'Waze' })).toHaveAttribute('href', /waze\.com\/ul/);
  await sheet.getByRole('button', { name: 'Copy address' }).click();
  await expect(sheet.getByRole('status')).toHaveText('Address copied');
  if (browserName === 'chromium') {
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('No 10 Lorong');
  }
});

test('a direct story link lands on the card and browser Back returns to the weekend', async ({ page }) => {
  await enter(page, `${sunday}#/e/anand/2`);
  await expect(cardTitle(page)).toHaveText('Gurdwara checklist');
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await expect(dialog(page)).not.toBeVisible();
  await page.goForward();
  await expect(cardTitle(page)).toHaveText('Gurdwara checklist');
});

test('tabs, mode filtering, deck transitions, and keyboard focus recovery', async ({ page }) => {
  await enter(page, saturday);
  await expect(page.locator('#day-panel li')).toHaveCount(5);
  await page.getByRole('tab', { name: /Saturday/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /Sunday/ })).toBeFocused();
  await page.keyboard.press('Home');
  const haldi = page.locator('.event-grid[data-deck=haldi]');
  await haldi.click();
  await expect(cardTitle(page)).toHaveText('Haldi');
  for (let i = 0; i < 3; i++) await next(page).click();
  await expect(cardTitle(page)).toHaveText(/Turmeric and yogurt/);
  await dialog(page).getByRole('button', { name: 'Full guide' }).click();
  await page.getByRole('button', { name: /I know the basics/ }).click();
  await expect(cardTitle(page)).toHaveText('The red and yellow thread');
  await expect(page).toHaveURL(/#\/e\/haldi\/3$/);
  await page.reload();
  await expect(dialog(page).getByRole('button', { name: 'Essentials' })).toBeVisible();
  await next(page).click();
  await expect(cardTitle(page)).toContainText('feeding');
  await next(page).click();
  await dialog(page).getByRole('button', { name: /Show more about this/ }).click();
  await expect(cardTitle(page)).toHaveText(/Turmeric and yogurt/);
  await expect(dialog(page).getByRole('button', { name: 'Full guide' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(cardTitle(page)).toHaveText('The red and yellow thread');
  await page.goto(`${saturday}#/e/haldi/6`);
  await expect(cardTitle(page)).toHaveText('Step up, step down');
  await next(page).click();
  await next(page).click();
  await expect(cardTitle(page)).toHaveText('Mehendi');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).not.toBeVisible();
  await expect(haldi).toBeFocused();
});

test('downloads single-event and weekend calendars and builds correct contact links', async ({ page }) => {
  await enter(page);
  await page.locator('.event-grid[data-deck=haldi]').click();
  await dialog(page).getByRole('button', { name: 'Add to calendar' }).click();
  const sheet = page.locator('#sheet');
  await expect(sheet.getByRole('link', { name: 'Google Calendar' })).toHaveAttribute('href', /dates=20261212T013000Z%2F20261212T040000Z/);
  const download = () => Promise.all([
    page.waitForEvent('download'), sheet.getByRole('button', { name: 'Download .ics' }).click(),
  ]).then(async ([file]) => readFile(await file.path(), 'utf8'));
  expect(await download()).toContain('DTSTART:20261212T013000Z');
  await sheet.getByRole('button', { name: 'Close sheet' }).click();
  await dialog(page).getByRole('button', { name: 'Close story' }).click();
  await page.getByRole('button', { name: 'Add the weekend to your calendar' }).click();
  expect((await download()).match(/BEGIN:VEVENT/g)).toHaveLength(9);
  await sheet.getByRole('button', { name: 'Close sheet' }).click();
  await page.getByRole('button', { name: 'Who to call' }).click();
  await expect(sheet.getByRole('link', { name: 'Call Venkat' })).toHaveAttribute('href', /^tel:\+65\d{8}$/);
  await expect(sheet.getByRole('link', { name: 'WhatsApp Hashwin' })).toHaveAttribute('href', /^https:\/\/wa\.me\/65\d{8}$/);
});

test('mobile guest can swipe among decks and swipe down to close', async ({ browserName, page, context }) => {
  test.skip(browserName !== 'chromium', 'Native touch input in this test uses Chromium CDP.');
  await enter(page, `${saturday}#/e/haldi/2`);
  const cdp = await context.newCDPSession(page);
  await swipe(cdp, 335, 330, -275, 0);
  await expect(cardTitle(page)).toHaveText('Mehendi');
  await expect(page).toHaveURL(/#\/e\/mehendi$/);
  await expect(dialog(page).locator('.story-outgoing')).toHaveCount(0);
  await swipe(cdp, 64, 250, 245, 0);
  await expect(cardTitle(page)).toHaveText('Haldi');
  await expect(dialog(page).locator('.story-outgoing')).toHaveCount(0);
  await swipe(cdp, 210, 280, 0, 170);
  await expect(dialog(page)).not.toBeVisible();

  await page.goto(`${saturday}#/e/hindu/5`);
  const scroll = dialog(page).locator('.story-scroll');
  await scroll.evaluate(el => { el.scrollTop = 200; });
  await swipe(cdp, 8, 180, 0, 120);
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBeLessThan(200);
  await expect(cardTitle(page)).toHaveText('Why walk around a fire?');

  await scroll.evaluate(el => { el.scrollTop = 0; });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: 110, y: 180, id: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: 110, y: 180, id: 1 }, { x: 280, y: 180, id: 2 }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ x: 110, y: 310, id: 1 }, { x: 280, y: 310, id: 2 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(cardTitle(page)).toHaveText('Why walk around a fire?');
});

test('every story and lazy module still opens offline at the project subpath', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(saturday);
  const sheet = page.locator('#sheet');
  await expect(sheet.getByRole('status')).toHaveText('Saved for offline');
  await sheet.getByRole('button', { name: 'Yes, explain everything' }).click();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sam & Nikhil', exact: true })).toBeVisible();
  for (const deck of Object.values(decks)) {
    for (const [i, card] of deck.cards.entries()) {
      await page.goto(`${saturday}#/e/${deck.id}/${i + 1}`);
      await expect(cardTitle(page)).toHaveText(card.title);
      if (card.interaction) await expect(dialog(page).locator('.sn-interaction').first()).toBeVisible();
    }
  }
  await expect(page.getByRole('button', { name: 'Back to the weekend' })).toBeVisible();
  await next(page).click();
  await expect(page.locator('#weekend-title')).toBeVisible();
  expect(errors).toEqual([]);
});

test('henna color ages and saves, rounds work without motion, and rice has a fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, '?now=2026-12-12T13:00#/e/mehendi/3');
  await expect(page.getByText('Fresh stain')).toBeVisible();
  const stain = () => page.locator('.sn-henna-ink').evaluate(el => getComputedStyle(el).stroke);
  await expect.poll(stain).toBe('rgb(229, 138, 58)');
  await page.goto('?now=2026-12-13T01:00#/e/mehendi/3');
  await expect.poll(stain).toBe('rgb(161, 85, 36)');
  await page.goto('?now=2026-12-13T13:00#/e/mehendi/3');
  await expect.poll(stain).toBe('rgb(92, 31, 14)');
  await page.getByLabel('When did you get your henna?').fill('14:20');
  await page.getByRole('button', { name: 'Set time' }).click();
  await page.reload();
  await expect(page.getByLabel('When did you get your henna?')).toHaveValue('14:20');
  await page.goto(`${sunday}#/e/hindu/5`);
  const slider = page.getByRole('slider');
  await expect(slider).toHaveAttribute('step', '1');
  await slider.fill('7');
  await expect(page.getByText('Round 7 of 9', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Earth', exact: true })).toBeVisible();
  await next(page).click();
  await page.getByRole('button', { name: 'Throw', exact: true }).click();
  await expect(page.locator('.sn-rice [role=status]')).not.toBeEmpty();
  await expect(page.locator('canvas.sn-fx')).toHaveCount(0);
});

test('light and glow work on mobile and dismiss without closing the story', async ({ page }) => {
  await enter(page, `${saturday}#/e/sangeet/5`);
  await page.getByRole('button', { name: 'Light your lamp' }).click();
  await expect(page.getByRole('button', { name: 'Put out the lamp' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Put out the lamp' })).not.toBeVisible();
  await expect(cardTitle(page)).toHaveText(/The Jaggo/);
  await page.goto(`${saturday}#/e/sangeet/3`);
  await page.getByRole('button', { name: 'Glow for the first dance' }).click();
  await page.getByRole('button', { name: 'Turn off the glow' }).click();
  await expect(cardTitle(page)).toContainText('the menu');
});

test('illustrated card buttons complete without accidentally navigating', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, `${saturday}#/e/haldi/5`);
  await page.getByRole('button', { name: 'Feed a sweet' }).click();
  await expect(page.getByText('Wishing you a sweet life ahead')).toBeVisible();
  await expect(page).toHaveURL(/#\/e\/haldi\/5$/);
  await next(page).click();
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: /^Step (up|down)$/ }).click();
  await expect(page.getByText('7 of 7', { exact: true })).toBeVisible();
  await page.goto(`${saturday}#/e/mehendi/4`);
  await page.getByRole('button', { name: 'Show me' }).click();
  await expect(page.getByText('There’s the hidden heart!')).toBeVisible();
  await page.goto(`${saturday}#/e/chura/2`);
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Add a bangle' }).click();
  await expect(page.getByText('8 of 8 bangles')).toBeVisible();
  await page.goto(`${sunday}#/e/anand/6`);
  await page.getByRole('button', { name: 'Cup both hands' }).click();
  await expect(page.getByText('Ready to receive Karah Prasad.')).toBeVisible();
  await next(page).click();
  await page.getByRole('button', { name: 'Pass a tissue' }).click();
  await page.reload();
  await expect(page.getByText('You’ve passed 1 tissue')).toBeVisible();
});

test('mobile layout, privacy settings, and accessibility rules', async ({ page }) => {
  await enter(page, sunday);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow');
  expect(await (await page.request.get('robots.txt')).text()).toContain('Disallow: /');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect((await axe()).violations).toEqual([]);
  await page.getByRole('button', { name: /Check what to wear/ }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(6);
  expect((await axe()).violations).toEqual([]);
  await page.goto(`${sunday}#/e/hindu/5`);
  await expect(page.getByRole('slider')).toBeVisible();
  expect((await axe()).violations).toEqual([]);
});

test('narrow phones reflow at 200% text size without clipping stories or controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await enter(page, sunday);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await page.evaluate(() => document.fonts.ready);
  const fits = selector => expect.poll(() => page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1);
  await fits('html');
  await fits('.day-tabs');
  await page.getByRole('tab', { name: /Saturday/ }).click();
  await page.getByRole('tab', { name: /Sunday/ }).click();
  await page.getByRole('button', { name: 'Who to call' }).click();
  await fits('#sheet');
  await page.getByRole('button', { name: 'Close sheet' }).click();
  await expect(page.getByRole('button', { name: 'Who to call' })).toBeFocused();
  await page.getByRole('button', { name: /Check what to wear/ }).click();
  await fits('.story-shell');
  await fits('.story-header');
  await page.goto(`${sunday}#/e/anand/8`);
  await fits('.story-nav');
  await page.goto(`${sunday}#/e/anand/2`);
  await page.setViewportSize({ width: 568, height: 320 });
  await fits('.story-shell');
  await expect.poll(() => dialog(page).locator('.story-scroll').evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(100);
  await dialog(page).getByRole('checkbox').last().check();
  await next(page).click();
  await expect(cardTitle(page)).toHaveText('First, the families meet');
});

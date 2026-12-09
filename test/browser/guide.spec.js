import { readFile } from 'node:fs/promises';
import { devices, expect, test } from '@playwright/test';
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

test('Sunday preview uses Malaysia time in London and the checklist persists', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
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
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('No 10 Lorong');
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

test('mobile guest can swipe among decks and swipe down to close', async ({ page, context }) => {
  await enter(page, `${saturday}#/e/haldi/2`);
  const cdp = await context.newCDPSession(page);
  async function swipe(x, y, dx, dy) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await swipe(335, 330, -275, 0);
  await expect(cardTitle(page)).toHaveText('Mehendi');
  await expect(page).toHaveURL(/#\/e\/mehendi$/);
  await expect(dialog(page).locator('.story-outgoing')).toHaveCount(0);
  await swipe(64, 250, 245, 0);
  await expect(cardTitle(page)).toHaveText('Haldi');
  await expect(dialog(page).locator('.story-outgoing')).toHaveCount(0);
  await swipe(210, 280, 0, 170);
  await expect(dialog(page)).not.toBeVisible();
});

test('every story and lazy module still opens offline at the project subpath', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enter(page);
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

test('mobile layout, privacy settings, and accessibility rules', async ({ browser, page }) => {
  await enter(page, sunday);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow');
  expect(await (await page.request.get('robots.txt')).text()).toContain('Disallow: /');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(devices['Pixel 7'].viewport.width);
  const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect((await axe()).violations).toEqual([]);
  await page.getByRole('button', { name: /Check what to wear/ }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(6);
  expect((await axe()).violations).toEqual([]);
  await page.goto(`${sunday}#/e/hindu/5`);
  await expect(page.getByRole('slider')).toBeVisible();
  expect((await axe()).violations).toEqual([]);

  const narrow = await browser.newPage({ viewport: { width: 320, height: 640 } });
  try {
    await narrow.goto(await page.locator('#home .brand').evaluate(el => el.href));
    await narrow.getByRole('button', { name: /explain everything/ }).click();
    expect(await narrow.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    await narrow.close();
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countdown, getNowNext, malaysiaClock, malaysiaDay, malaysiaTime, timeRange,
} from '../src/lib/time.js';
import { buildCalendar, downloadCalendar, googleCalendarUrl } from '../src/lib/ics.js';
import { session, store } from '../src/lib/store.js';
import { events, venues } from '../src/content/events.js';

const { haldi, 'lunch-sat': lunch, mehendi, chura, sangeet, hindu, anand } =
  Object.fromEntries(events.map((event) => [event.id, event]));
const site = 'https://example.com/wedding/?one=1&two=2';
const stamp = new Date('2026-12-11T20:00:00+08:00');

const previews = [
  ['2026-12-11T20:00', { state: 'before', next: haldi, progress: 0 }],
  ['2026-12-12T10:00', { state: 'now', current: haldi, next: lunch, progress: 0.2 }],
  ['2026-12-12T16:30', { state: 'gap', next: sangeet, progress: 0 }],
  ['2026-12-12T23:00', { state: 'now', current: sangeet, next: hindu, progress: 10 / 11 }],
  ['2026-12-13T07:00', { state: 'gap', next: hindu, progress: 0 }],
  ['2026-12-13T10:45', { state: 'gap', next: anand, progress: 0 }],
  ['2026-12-13T15:00', { state: 'after', progress: 0 }],
];

for (const [timezone, offset] of [
  ['Europe/London', 0], ['America/Los_Angeles', 480], ['Asia/Kuala_Lumpur', -480],
]) {
  test(`all seven preview cases use Malaysia time with OS TZ=${timezone}`, () => {
    const previous = process.env.TZ;
    process.env.TZ = timezone;
    try {
      assert.equal(new Date('2026-12-13T00:00:00Z').getTimezoneOffset(), offset);
      for (const [time, expected] of previews) {
        const now = malaysiaClock(`?now=${time}`)();
        assert.equal(now.getTime(), Date.parse(`${time}:00+08:00`), time);
        assert.deepEqual(getNowNext(events, now), expected, time);
      }
      assert.equal(malaysiaDay('2026-12-12T16:00:00Z'), '2026-12-13');
      assert.equal(malaysiaTime('2026-12-12T16:00:00Z'), '12:00 AM');
      assert.equal(malaysiaTime(Date.parse(lunch.start)), '12:00 PM');
      assert.equal(timeRange(haldi), '9:30 AM – 12:00 PM');
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });
}

test('clock reads the current URL by default, freezes valid overrides, and ignores invalid ones', (t) => {
  overrideGlobal(t, 'location', { value: { search: '?now=2026-12-13T10:45' } });
  const clock = malaysiaClock();
  const first = clock();
  first.setTime(0);
  assert.equal(clock().toISOString(), '2026-12-13T02:45:00.000Z');
  assert.equal(malaysiaClock('?now=2026-12-13T10:45+08:00')().getTime(), clock().getTime());
  assert.equal(malaysiaClock('?now=2026-12-13T10:45%2B08:00')().getTime(), clock().getTime());
  assert.equal(malaysiaClock('?now=2026-12-13T02:45Z')().getTime(), clock().getTime());

  for (const search of ['', '?now=', '?now=banana', '?now=2026-02-30T10:15', '?now=2026-13-01T10:15']) {
    const before = Date.now();
    const actual = malaysiaClock(search)().getTime();
    assert.ok(actual >= before && actual <= Date.now(), search);
  }
});

test('now/next uses an inclusive start and exclusive end for all nine events', () => {
  const shuffled = Object.freeze([...events].reverse());
  for (const [index, event] of events.entries()) {
    const next = events[index + 1];
    const atStart = getNowNext(shuffled, Date.parse(event.start));
    assert.deepEqual(atStart, {
      state: 'now', current: event, ...(next ? { next } : {}), progress: 0,
    });
    const almostEnd = getNowNext(shuffled, Date.parse(event.end) - 1);
    assert.equal(almostEnd.current, event);
    assert.ok(almostEnd.progress < 1 && almostEnd.progress > 0.99);

    const atEnd = getNowNext(shuffled, Date.parse(event.end));
    if (!next) assert.deepEqual(atEnd, { state: 'after', progress: 0 });
    else if (next.start === event.end) assert.equal(atEnd.current, next);
    else assert.deepEqual(atEnd, { state: 'gap', next, progress: 0 });
  }
  assert.deepEqual(getNowNext([], 0), { state: 'after', progress: 0 });
});

test('countdown gives compact days/hours or hours/minutes and never goes negative', () => {
  assert.equal(countdown(hindu.start, '2026-12-12T03:15:00+08:00'), '1d 4h');
  assert.equal(countdown(haldi.start, stamp), '13h 30m');
  assert.equal(countdown(sangeet.start, '2026-12-12T16:00:00+08:00'), '2h');
  assert.equal(countdown(anand.start, malaysiaClock('?now=2026-12-13T10:45')()), '15m');
  assert.equal(countdown(chura.start, Date.parse(mehendi.end) - 500), '1m');
  assert.equal(countdown(chura.start, mehendi.end), '0m');
  assert.equal(countdown(haldi.start, lunch.start), '0m');
});

function unfold(calendar) {
  return calendar.replace(/\r\n[ \t]/g, '');
}

test('weekend calendar has nine distinct events and required UTC date-time fields', () => {
  const calendar = buildCalendar(events, venues, site, stamp);
  const lines = unfold(calendar).split('\r\n');
  assert.deepEqual(lines.slice(0, 3), [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sam & Nikhil//Wedding Guide//EN',
  ]);
  assert.deepEqual(lines.slice(-2), ['END:VCALENDAR', '']);
  const entries = unfold(calendar).match(/BEGIN:VEVENT\r\n[\s\S]+?\r\nEND:VEVENT/g);
  assert.equal(entries.length, 9);
  assert.equal(new Set(lines.filter((line) => line.startsWith('UID:'))).size, 9);
  for (const [index, entry] of entries.entries()) {
    assert.match(entry, /DTSTAMP:20261211T120000Z\r\n/);
    assert.match(entry, /DTSTART:\d{8}T\d{6}Z\r\nDTEND:\d{8}T\d{6}Z\r\n/);
    assert.ok(entry.includes(`SUMMARY:${events[index].name}\r\n`));
  }
  assert.match(entries[0], /DTSTART:20261212T013000Z\r\nDTEND:20261212T040000Z/);
  assert.match(entries[5], /DTSTART:20261212T231500Z\r\nDTEND:20261213T003000Z/);
  assert.match(entries[7], /DTSTART:20261213T030000Z\r\nDTEND:20261213T043000Z/);
  assert.ok(entries[7].includes('LOCATION:Darbar Sri Guru Granth Sahib Ji\\, No 10 Lorong 51A/227B\\, Section 51A\\, 46100 Petaling Jaya\\, Selangor'));
});

test('calendar uses CRLF and folds at 75 UTF-8 bytes without changing event text', () => {
  const event = {
    ...anand,
    name: 'Ceremony; family, friends \\ everyone',
    description: 'ä🌺婚'.repeat(30) + '\r\nNo phones\rShoes off\nPlease arrive early.',
    dress: 'Cover your head; bring a scarf.',
    note: 'Ceremony around 11:30 AM',
  };
  const calendar = buildCalendar([event], venues, site, stamp);
  assert.doesNotMatch(calendar.replaceAll('\r\n', ''), /[\r\n]/);
  assert.match(calendar, /\r\n /);
  for (const line of calendar.split('\r\n')) {
    assert.ok(Buffer.byteLength(line) <= 75, line);
    assert.equal(Buffer.from(line).toString('utf8'), line);
  }
  const full = unfold(calendar);
  assert.ok(full.includes('SUMMARY:Ceremony\\; family\\, friends \\\\ everyone\r\n'));
  assert.ok(full.includes(`DESCRIPTION:${'ä🌺婚'.repeat(30)}\\nNo phones\\nShoes off\\nPlease arrive early.\\n\\n` +
    `Ceremony around 11:30 AM\\n\\nDress code: Cover your head\\; bring a scarf.\\n\\n${site}\r\n`));
  assert.deepEqual(full.match(/^UID:.*$/gm), unfold(buildCalendar(events, venues, site)).match(/^UID:anand.*$/gm));
});

test('Google Calendar link encodes the UTC date range, venue, dress, and guide URL', () => {
  const event = {
    ...anand, name: 'Anand Karaj & lunch', description: 'Join us for Anand Karaj.',
    note: 'Arrive by 11:00 AM', dress: 'Cover your head',
  };
  const url = new URL(googleCalendarUrl(event, venues.gurdwara, site));
  assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    action: 'TEMPLATE',
    text: 'Anand Karaj & lunch',
    dates: '20261213T030000Z/20261213T043000Z',
    details: `Join us for Anand Karaj.\n\nArrive by 11:00 AM\n\nDress code: Cover your head\n\n${site}`,
    location: `${venues.gurdwara.name}, ${venues.gurdwara.address}`,
  });
});

test('calendar download clicks and detaches the link, then revokes the Blob URL', async (t) => {
  const calls = [];
  let blob;
  let revoke;
  const anchor = { click: () => calls.push('click'), remove: () => calls.push('remove') };
  overrideGlobal(t, 'document', { value: {
    createElement(tag) {
      assert.equal(tag, 'a');
      return anchor;
    },
    body: { append: (element) => calls.push(element) },
  } });
  t.mock.method(URL, 'createObjectURL', (value) => {
    blob = value;
    return 'blob:calendar';
  });
  t.mock.method(URL, 'revokeObjectURL', (url) => calls.push(url));
  t.mock.method(globalThis, 'setTimeout', (callback) => { revoke = callback; });

  downloadCalendar([haldi], venues, site);
  assert.equal(anchor.href, 'blob:calendar');
  assert.equal(anchor.download, 'haldi.ics');
  assert.equal(blob.type, 'text/calendar;charset=utf-8');
  assert.match(await blob.text(), /BEGIN:VEVENT\r\n[\s\S]+?SUMMARY:Haldi\r\n/);
  assert.deepEqual(calls, [anchor, 'click', 'remove']);
  revoke();
  assert.deepEqual(calls, [anchor, 'click', 'remove', 'blob:calendar']);
});

test('storage serializes JSON and keeps local and session values separate', (t) => {
  const local = new Map([['broken', '{']]);
  const tab = new Map();
  overrideGlobal(t, 'localStorage', { value: storageMock(local) });
  overrideGlobal(t, 'sessionStorage', { value: storageMock(tab) });
  assert.equal(store.get('missing', 'default'), 'default');
  assert.equal(store.get('broken', 'default'), 'default');
  assert.equal(session.get('mode', 'full'), 'full');
  store.set('mode', 'essentials');
  session.set('mode', { card: 0 });
  store.set('checked', false);
  store.set('henna', null);
  assert.equal(local.get('mode'), '"essentials"');
  assert.equal(tab.get('mode'), '{"card":0}');
  assert.equal(store.get('mode'), 'essentials');
  assert.deepEqual(session.get('mode'), { card: 0 });
  assert.equal(store.get('checked', true), false);
  assert.equal(store.get('henna', 'default'), null);
  const circular = {};
  circular.self = circular;
  store.set('mode', circular);
  store.set('mode', undefined);
  assert.equal(store.get('mode'), 'essentials');
});

test('blocked storage and quota failures do not break reads or lose the current choice', (t) => {
  const block = () => { throw new Error('Storage unavailable'); };
  overrideGlobal(t, 'localStorage', { get: block });
  overrideGlobal(t, 'sessionStorage', { value: { getItem: () => '"previous"', setItem: block } });
  assert.equal(store.get('checklist', 'default'), 'default');
  store.set('checklist', [true, false]);
  assert.deepEqual(store.get('checklist'), [true, false]);
  session.set('deck', 'sangeet');
  assert.equal(session.get('deck'), 'sangeet');

  const tab = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storageMock(tab) });
  session.set('deck', 'hindu');
  assert.equal(tab.get('deck'), '"hindu"');
  tab.set('deck', '"anand"');
  assert.equal(session.get('deck'), 'anand');
});

function storageMock(data) {
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function overrideGlobal(t, name, descriptor) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, ...descriptor });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, name, previous);
    else delete globalThis[name];
  });
}

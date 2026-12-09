const malaysiaZone = 'Asia/Kuala_Lumpur';
const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: malaysiaZone, hour: 'numeric', minute: '2-digit', hour12: true,
});
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: malaysiaZone, year: 'numeric', month: '2-digit', day: '2-digit',
});

export function malaysiaClock(search = globalThis.location?.search) {
  // URLSearchParams treats a raw `+` as a space; accept pasted ISO offsets too.
  const override = new URLSearchParams(search).get('now')?.replace(/ (\d{2}:\d{2})$/, '+$1');
  // An ISO wall-clock time without a zone is always Malaysia time in preview.
  const match = override?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)(Z|[+-]\d{2}:\d{2})?$/);
  if (match) {
    const [, day, time, zone = '+08:00'] = match;
    const midnight = new Date(`${day}T00:00:00Z`);
    const instant = Date.parse(`${day}T${time}${zone}`);
    // Date.parse can roll an impossible date (e.g. February 30) into the next month.
    if (Number.isFinite(instant) && midnight.toISOString().startsWith(day)) {
      return () => new Date(instant);
    }
  }
  return () => new Date();
}

export function malaysiaTime(value) {
  return timeFormat.format(new Date(value)).replace(/\s+/g, ' ');
}

export function malaysiaDay(value) {
  const parts = Object.fromEntries(dayFormat.formatToParts(new Date(value)).map(
    ({ type, value: part }) => [type, part],
  ));
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}`;
}

export function timeRange(event) {
  return `${malaysiaTime(event.start)} – ${malaysiaTime(event.end)}`;
}

export function getNowNext(events, now) {
  const instant = +new Date(now);
  const timeline = events.map((event) => ({
    event, start: Date.parse(event.start), end: Date.parse(event.end),
  })).sort((a, b) => a.start - b.start);

  for (const [index, { event, start, end }] of timeline.entries()) {
    if (instant < start) {
      return { state: index === 0 ? 'before' : 'gap', next: event, progress: 0 };
    }
    if (instant < end) {
      const current = { state: 'now', current: event, progress: (instant - start) / (end - start) };
      if (timeline[index + 1]) current.next = timeline[index + 1].event;
      return current;
    }
  }
  return { state: 'after', progress: 0 };
}

export function countdown(target, now) {
  const minutes = Math.max(0, Math.ceil((new Date(target) - new Date(now)) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const remainder = minutes % 60;

  if (days) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours) return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
  return `${remainder}m`;
}

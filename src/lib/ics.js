const encoder = new TextEncoder();

function utc(value) {
  return new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&');
}

function fold(line) {
  let folded = '';
  let bytes = 0;
  for (const character of line) {
    const size = character.codePointAt(0) < 128 ? 1 : encoder.encode(character).length;
    if (bytes + size > 75) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

function location(venue) {
  return [venue?.name, venue?.address].filter(Boolean).join(', ');
}

function details(event, siteUrl) {
  return [
    event.description,
    event.note,
    event.dress && `Dress code: ${event.dress}`,
    siteUrl,
  ].filter(Boolean).join('\n\n');
}

export function buildCalendar(events, venues, siteUrl, stamp = new Date()) {
  const timestamp = utc(stamp);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sam & Nikhil//Wedding Guide//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const event of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeText(event.id)}@sam-and-nikhil-wedding`,
      `DTSTAMP:${timestamp}`,
      `DTSTART:${utc(event.start)}`,
      `DTEND:${utc(event.end)}`,
      `SUMMARY:${escapeText(event.name)}`,
      `DESCRIPTION:${escapeText(details(event, siteUrl))}`,
      `LOCATION:${escapeText(location(venues[event.venue]))}`,
      'END:VEVENT',
    );
  }
  return `${lines.concat('END:VCALENDAR').map(fold).join('\r\n')}\r\n`;
}

export function downloadCalendar(events, venues, siteUrl) {
  const anchor = document.createElement('a');
  const blob = new Blob([buildCalendar(events, venues, siteUrl)], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  try {
    anchor.href = url;
    anchor.download = events.length === 1 ? `${events[0].id}.ics` : 'sam-and-nikhil-wedding.ics';
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Let the browser start reading the download before releasing the Blob.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function googleCalendarUrl(event, venue, siteUrl) {
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.name,
    dates: `${utc(event.start)}/${utc(event.end)}`,
    details: details(event, siteUrl),
    location: location(venue),
  });
  return url.href;
}

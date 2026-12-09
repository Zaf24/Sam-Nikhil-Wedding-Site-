const icons = {
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  upRight: '<path d="M6 18 18 6M6 6h12v12"/>',
  down: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/>',
  book: '<path d="M12 5v15m0-14c-3-3-6-3-9-2v14c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 2Z"/>',
  phone: '<path d="M7 3H4a1 1 0 0 0-1 1c0 9 8 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2-2-5Z"/>',
  chat: '<path d="M21 11a9 9 0 0 1-13 8l-5 2 1.5-5A9 9 0 1 1 21 11Z"/><path d="M8 11h.01m4 0h.01m4 0h.01"/>',
  flower: '<path d="M12 9c-6-7 6-7 0 0 9-4 9 7 0 3 6 7-6 7 0 0-9 4-9-7 0-3Z"/><circle cx="12" cy="10.5" r="1.5"/>',
  meal: '<path d="M4 16h16M6 16a6 6 0 0 1 12 0m-6-6V8M3 19h18"/>',
};

export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
}

export function asset(path) {
  return `${import.meta.env.BASE_URL}img/${path}`;
}

function petals(count, x, y, orbit, rx, ry) {
  return Array.from({ length: count }, (_, n) =>
    `<ellipse cx="${x}" cy="${y - orbit}" rx="${rx}" ry="${ry}" transform="rotate(${n * 360 / count} ${x} ${y})"/>`).join('');
}

export function bloom(x = 100, y = 93) {
  return `${petals(12, x, y, 34, 13, 30)}${petals(8, x, y, 20, 10, 20)}<circle cx="${x}" cy="${y}" r="12"/><circle cx="${x}" cy="${y}" r="5" fill="currentColor"/>`;
}

export function florets() {
  return `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${bloom(100, 100)}<circle cx="100" cy="100" r="75" stroke-dasharray="1 5"/></svg>`;
}

const motifs = {
  haldi: `${bloom(100, 91)}<path d="M100 155v20m0-10c-12 0-23-4-32-14 16-2 25 3 32 14Zm0 0c12 0 23-4 32-14-16-2-25 3-32 14Z"/>`,
  mehendi: '<path d="M111 163c-17-1-22-9-30-21l-23-29a7 7 0 0 1 10-10l13 11-12-47c-2-9 9-12 12-4l11 30-7-52c-1-9 11-11 13-2l9 48 2-54c0-9 12-9 12 0l2 55 10-38c3-8 14-4 12 4l-7 40c13-23 23-13 19-4l-9 29c-4 21-10 42-37 44Z"/><path d="M111 145c-21 0-27-25-10-37 15-10 34 8 22 21-8 8-20 1-16-7 3-6 10-3 8 2m-31-13 13 4m28-27 4 13m-33-10 5 12m-27-23 13-4m4-15 12-3m8-4 11 1m10 11 10 3"/><circle cx="114" cy="121" r="25" stroke-dasharray="1 4"/>',
  chura: '<g transform="rotate(-24 100 100)"><ellipse cx="100" cy="80" rx="52" ry="23"/><path d="M48 80v11c0 13 23 23 52 23s52-10 52-23V80"/><ellipse cx="100" cy="80" rx="44" ry="16"/><path d="M48 97v13c0 13 23 23 52 23s52-10 52-23V97M48 115v13c0 13 23 23 52 23s52-10 52-23v-13M58 103l3 9m15-3 2 10m21-6v10m21-12-2 10m20-16-3 10"/></g><path d="m145 40 4-10 4 10 10 4-10 4-4 10-4-10-10-4Zm-108 92 3-7 3 7 7 3-7 3-3 7-3-7-7-3Z"/>',
  sangeet: '<path d="M100 124c-18 2-25-14-17-28 4-7 12-12 11-29 17 9 29 28 25 43-3 11-10 15-19 14Z"/><path d="M100 122c-8-3-11-9-5-17 4-6 5-10 5-15 9 10 15 24 0 32Z"/><path d="M45 127q55 23 110 0-15 38-55 38t-55-38Zm10 13q45 14 90 0m-45-83V37m-24 28L63 48m60 17 13-17M66 86l-13-7m81 7 13-7"/><path d="m48 48 4-10 4 10 10 4-10 4-4 10-4-10-10-4Z"/>',
  hindu: '<path d="M101 132c-30 3-50-14-42-39 4-13 15-19 15-37 10 5 14 13 15 23 4-18 22-29 18-51 26 15 40 41 35 67-4 24-19 36-41 37Z"/><path d="M101 132c-16 0-25-13-15-26 5-6 16-13 18-25 14 13 25 34 12 46m-65 11h98l-9 17H60Zm6 17h86l8 13H49Zm12-7h62m-67 13h72"/><path d="M55 46v13m-7-6h14m87 12v13m-6-6h12"/>',
  anand: '<path d="M42 145V86q0-26 58-50 58 24 58 50v59m-101 0V94q0-24 43-44 43 20 43 44v51M33 145h134m-122 10h110m-98 9h86M100 75v36m-12-25 12 12 12-12m-31 16 19 18 19-18"/><circle cx="100" cy="129" r="3"/>',
};

export function motif(theme, ornament = false) {
  return `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="${ornament ? 1.45 : 5}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ornament ? '<path d="M28 148V92q0-38 72-68 72 30 72 68v56M20 151v-61q0-43 80-74 80 31 80 74v61M32 177h136" opacity=".45"/>' : ''}${motifs[theme] ?? bloom()}</svg>`;
}

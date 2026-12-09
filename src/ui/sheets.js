import { contacts } from '../content/contacts.js';
import { events, venues } from '../content/events.js';
import { downloadCalendar, googleCalendarUrl } from '../lib/ics.js';
import { icon } from './art.js';

const place = venue => [venue.name, venue.address].filter(Boolean).join(', ');
export const mapsUrl = venue => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place(venue))}`;
export const wazeUrl = venue => `https://waze.com/ul?q=${encodeURIComponent(venue.address || venue.name)}&navigate=yes`;

const sheetHeader = (title, label) => `<header class="sheet-header">
  <div><p class="eyebrow">${label}</p><h2 id="sheet-title">${title}</h2></div>
  <form method="dialog"><button class="round-button" aria-label="Close sheet">${icon('close')}</button></form>
</header>`;

function external(href, label, glyph) {
  return `<a class="pill" href="${href}" target="_blank" rel="noopener noreferrer">${icon(glyph, 16)} ${label}</a>`;
}

export function attachSheet(dialog, { getMode, setMode, toast }) {
  let context = {};
  let opener = null;
  const siteUrl = () => new URL('./', location.href).href;

  function open(type, id, options = {}) {
    if (dialog.open) return;
    opener = options.opener ?? document.activeElement;
    context = { type, options };
    const event = events.find(item => item.id === id);
    if (type === 'mode') {
      dialog.innerHTML = `${sheetHeader('Is this your first Indian wedding?', 'Make it yours')}
        <p>Pick how much detail you’d like. You can change this anytime.</p>
        <div class="mode-options">
          ${[['full', 'Yes, explain everything', 'Full guide · Every story and tradition'],
            ['essentials', 'I know the basics', 'Essentials · What to see and do']].map(([value, title, copy]) =>
            `<button type="button" class="mode-option" data-choice="${value}" aria-pressed="${getMode() === value}">
              ${icon(value === 'full' ? 'book' : 'flower')} <span><strong>${title}</strong><small>${copy}</small></span>${icon('chevron', 17)}
            </button>`).join('')}
        </div>`;
    } else if (type === 'contacts') {
      dialog.innerHTML = `${sheetHeader('Who to call', 'A little help')}
        <p>Got a question during the celebrations? Look for one of these friendly faces.</p>
        <ul class="contacts-list">${contacts.map(({ name, role, number }) =>
          `<li><div><strong>${name}</strong><small>${role} · ${number}</small></div>
            <div class="contact-actions">
              <a class="round-button" aria-label="Call ${name}" href="tel:${number.replace(/[^+\d]/g, '')}">${icon('phone', 17)}</a>
              <a class="round-button" aria-label="WhatsApp ${name}" href="https://wa.me/${number.replace(/\D/g, '')}" target="_blank" rel="noopener noreferrer">${icon('chat', 19)}</a>
            </div></li>`).join('')}</ul>`;
    } else if (type === 'calendar') {
      context.event = event;
      dialog.innerHTML = `${sheetHeader(event ? `Add ${event.name}` : 'Add the whole weekend', 'Save the date')}
        <p>${event ? 'Save this event in your calendar.' : 'Save all nine events, including meals, in one calendar file.'} Your calendar will display the times in its own time zone.</p>
        <div class="sheet-actions">
          <button type="button" class="pill primary" data-download>${icon('calendar', 17)} Download .ics</button>
          ${event ? external(googleCalendarUrl(event, venues[event.venue], siteUrl()), 'Google Calendar', 'upRight') : ''}
        </div>
        ${event ? '' : `<details class="google-list"><summary>Add individual events to Google Calendar</summary>
          <ul>${events.map(item => `<li>${external(googleCalendarUrl(item, venues[item.venue], siteUrl()), item.name, 'upRight')}</li>`).join('')}</ul>
        </details>`}`;
    } else if (type === 'maps' && event) {
      const venue = venues[event.venue];
      context.venue = venue;
      dialog.innerHTML = `${sheetHeader(venue.name, 'Getting there')}
        ${venue.address ? `<p data-address>${venue.address}</p>` : ''}
        <div class="sheet-actions">
          ${external(mapsUrl(venue), 'Google Maps', 'pin')}
          ${external(wazeUrl(venue), 'Waze', 'upRight')}
          ${venue.address ? '<button type="button" class="pill" data-copy>Copy address</button>' : ''}
        </div>`;
    } else {
      return;
    }
    dialog.insertAdjacentHTML('beforeend', '<p class="sheet-toast" data-toast role="status"></p>');
    dialog.returnValue = '';
    dialog.showModal();
  }

  dialog.addEventListener('click', async event => {
    if (event.target === dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    }
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      const value = choice.dataset.choice;
      dialog.close(value);
      setMode(value);
    }
    if (event.target.closest('[data-download]')) {
      downloadCalendar(context.event ? [context.event] : events, venues, siteUrl());
    }
    if (event.target.closest('[data-copy]')) {
      const request = context;
      try {
        await navigator.clipboard.writeText(request.venue.address);
        if (dialog.open && request === context) toast('Address copied', dialog);
      } catch {
        if (!dialog.open || request !== context) return;
        const address = dialog.querySelector('[data-address]');
        const range = document.createRange();
        range.selectNodeContents(address);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        toast('Address selected. Use your device’s Copy command.', dialog);
      }
    }
  });
  dialog.addEventListener('close', () => {
    if (context.type === 'mode' && context.options.firstVisit && !dialog.returnValue) setMode('full');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  return { open };
}

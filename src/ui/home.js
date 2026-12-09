import { events, venues } from '../content/events.js';
import { getNowNext, malaysiaDay, malaysiaTime, timeRange, countdown } from '../lib/time.js';
import floralPhoto from '../../Images Nikhil Site/Picture 1.jpg';
import gardenPhoto from '../../Images Nikhil Site/Picture 2.jpg';
import eveningPhoto from '../../Images Nikhil Site/Picture 4.jpg';
import { asset, florets, icon, motif } from './art.js';
import { mapsUrl } from './sheets.js';

const photos = [
  { src: asset('sam-and-nikhil.webp'), alt: 'Sam and Nikhil smiling at each other', width: 285, height: 190 },
  { src: floralPhoto, alt: 'Sam and Nikhil standing in front of a wall of flowers', width: 189, height: 126 },
  { src: gardenPhoto, alt: 'Sam and Nikhil looking at each other beneath a tree', width: 107, height: 161 },
  { src: asset('under-the-veil.webp'), alt: 'Sam and Nikhil beneath a wedding veil', width: 207, height: 138 },
  { src: eveningPhoto, alt: 'Sam and Nikhil dressed up together in a doorway at night', width: 160, height: 214 },
];

const photoCount = index => `Photo ${index + 1} of ${photos.length}`;

export const DAYS = [
  { date: '2026-12-12', day: 'Saturday', short: 'Sat', number: 12, title: 'The celebrations' },
  { date: '2026-12-13', day: 'Sunday', short: 'Sun', number: 13, title: 'The ceremonies' },
];

export function homeMarkup() {
  return `
    <header class="site-header frame">
      <a class="brand" href="#/" aria-label="The wedding weekend, home">
        <img src="${asset('monogram.svg')}" alt="" width="42" height="42">
        <span>The wedding<br>weekend</span>
      </a>
      <nav class="site-nav" aria-label="Guide">
        <button type="button" class="nav-link" data-action="schedule">The schedule</button>
        <button type="button" class="pill mode" data-sheet="mode">${icon('book', 17)} <span data-mode-label>Full guide</span></button>
      </nav>
    </header>
    <main>
      <section class="frame invitation" aria-labelledby="invitation-title">
        <div class="invitation-copy">
          <div class="corner corner-tl"></div><div class="corner corner-br"></div>
          <div class="invitation-floret">${florets()}</div>
          <p class="eyebrow"><span class="diamond"></span> The guest guide <span class="diamond"></span></p>
          <h1 id="invitation-title">Sam <i>&amp;</i> Nikhil</h1>
          <p class="invitation-date">12–13 December 2026 <span aria-hidden="true">·</span> Malaysia</p>
          <p class="invitation-intro">Two days, two cultures, a lot of food<br class="wide-break"> and even more dancing.</p>
          <button type="button" class="pill primary" data-action="schedule">Explore the weekend ${icon('down', 18)}</button>
        </div>
        <figure class="invitation-photo" aria-labelledby="photo-caption">
          <div class="photo-frame">
            <div class="photo-slides" role="group" aria-label="Wedding photos" tabindex="0">
              ${photos.map(({ src, alt, width, height }, index) =>
                `<img src="${src}" alt="${alt}" width="${width}" height="${height}" draggable="false" ${index ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join('')}
            </div>
          </div>
          <div class="photo-controls">
            <button type="button" class="round-button" data-photo-step="-1" aria-label="Previous photo">${icon('back', 19)}</button>
            <span role="status">${photoCount(0)}</span>
            <button type="button" class="round-button" data-photo-step="1" aria-label="Next photo">${icon('chevron', 19)}</button>
          </div>
          <figcaption id="photo-caption"><span class="diamond"></span> A weekend to remember <span class="diamond"></span></figcaption>
        </figure>
      </section>
      <section class="frame weekend" id="weekend" aria-labelledby="weekend-title" tabindex="-1">
        <header class="section-header">
          <div>
            <p class="eyebrow"><span class="diamond"></span> The itinerary</p>
            <h2 id="weekend-title">The weekend</h2>
          </div>
          <p class="timezone">${icon('clock', 16)} All times are in Malaysia time</p>
        </header>
        <div class="sunday-banner" hidden id="sunday-banner">
          <button type="button" data-deck="anand" data-card="checklist">
            ${icon('pin')} <span>Heading to the Gurdwara? <strong>Check what to wear</strong></span> ${icon('arrow')}
          </button>
        </div>
        <button type="button" data-deck="start" class="start-card">
          <span class="start-icon">${icon('book', 23)}</span>
          <span><span class="eyebrow">01 / The welcome</span><strong>Start here</strong><small>First Indian wedding? Here’s what to expect.</small></span>
          <span class="start-arrow">${icon('arrow')}</span>
        </button>
        <div class="day-tabs" role="tablist" aria-label="Wedding days">
          ${DAYS.map((day, i) => `<button type="button" role="tab" data-day="${i}" id="day-${i}" aria-controls="day-panel" aria-selected="false">
            <span class="tab-index">0${i + 1}</span> <span>${day.day}, ${day.number} Dec</span>
          </button>`).join('')}
        </div>
        <div id="day-panel" class="day-panel" role="tabpanel" tabindex="0"></div>
      </section>
    </main>
    <footer class="site-footer">
      <div class="frame footer-inner">
        <div><p class="eyebrow"><span class="diamond"></span> The little details</p><p class="footer-title">See you there.</p></div>
        <div class="footer-tools">
          <button type="button" class="pill" data-sheet="contacts">${icon('phone', 17)} Who to call</button>
          <button type="button" class="pill" data-sheet="calendar">${icon('calendar', 17)} Add the weekend to your calendar</button>
        </div>
      </div>
    </footer>
    <div class="live-dock" data-now></div>`;
}

export function attachPhotos(root) {
  const carousel = root.querySelector('.invitation-photo');
  const slides = carousel.querySelector('.photo-slides');
  const count = carousel.querySelector('[role=status]');
  const current = () => Math.max(0, Math.min(photos.length - 1, Math.round(slides.scrollLeft / slides.clientWidth)));
  let settling;
  let queued;

  const goTo = index => { slides.scrollLeft = slides.children[index].offsetLeft; };
  function step(direction) {
    const next = ((queued ?? current()) + direction + photos.length) % photos.length;
    // Let touch momentum finish so it cannot undo a button press.
    if (settling !== undefined) queued = next;
    else goTo(next);
  }
  carousel.addEventListener('click', event => {
    const control = event.target.closest('[data-photo-step]');
    if (control) step(Number(control.dataset.photoStep));
  });
  slides.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  slides.addEventListener('scroll', () => {
    clearTimeout(settling);
    settling = setTimeout(() => {
      settling = undefined;
      const label = photoCount(current());
      if (count.textContent !== label) count.textContent = label;
      if (queued !== undefined) {
        goTo(queued);
        queued = undefined;
      }
    }, 100);
  }, { passive: true });
}

export function showDay(root, i) {
  const day = DAYS[i];
  if (!day) return;
  root.querySelectorAll('[data-day]').forEach((tab, n) => {
    tab.setAttribute('aria-selected', String(n === i));
    tab.tabIndex = n === i ? 0 : -1;
  });
  const panel = root.querySelector('#day-panel');
  panel.setAttribute('aria-labelledby', `day-${i}`);
  panel.innerHTML = `<div class="day-heading"><span>Day 0${i + 1}</span><h3>${day.title}</h3></div>
    <ol class="events">${events.filter(event => malaysiaDay(event.start) === day.date).map((event, n) => {
      const card = `<span class="event-num">${String(n + 1).padStart(2, '0')}</span>
        <span class="event-icon">${event.deck ? motif(event.deck) : icon('meal', 22)}</span>
        <span class="event-detail"><strong>${event.name}</strong>${event.description ? `<span>${event.description}</span>` : ''}</span>
        <span class="event-logistics"><span>${timeRange(event)}</span><small>${icon('pin', 14)} ${venues[event.venue].short}</small></span>
        ${event.deck ? `<span class="event-arrow">${icon('chevron', 18)}</span>` : '<span></span>'}`;
      return `<li class="event-row" data-theme="${event.deck ?? 'meal'}">${event.deck
        ? `<button type="button" class="event-grid" data-deck="${event.deck}">${card}</button>`
        : `<div class="event-grid event-quiet">${card}</div>`}</li>`;
    }).join('')}</ol>`;
}

export function updateSunday(root, now) {
  root.querySelector('#sunday-banner').hidden = !(now >= new Date('2026-12-13T08:30:00+08:00')
    && now < new Date('2026-12-13T12:30:00+08:00'));
}

export function updateNow(root, now) {
  const { state, current, next, progress } = getNowNext(events, now);
  const event = current ?? next;
  let headline = 'Thank you for celebrating with us';
  let sub = 'The wedding weekend';
  if (state === 'before') {
    headline = `${event.name} starts in ${countdown(event.start, now)}`;
    sub = 'Saturday 12 December';
  } else if (state === 'now') {
    headline = `Now: ${current.name}`;
    sub = next ? `Next: ${next.name} at ${malaysiaTime(next.start)}` : 'Sunday 13 December';
  } else if (state === 'gap') {
    headline = `Next: ${event.name}`;
    sub = event.id === 'hindu' ? 'Seated by 7:15 AM' : `${malaysiaTime(event.start)} · in ${countdown(event.start, now)}`;
  }
  // Keep the focused control stable across clock ticks.
  const key = `${state}/${event?.id ?? ''}`;
  if (root.dataset.key !== key) {
    root.dataset.key = key;
    root.innerHTML = `<div class="live-inner">
      <span class="live-emblem" aria-hidden="true">${state === 'now' ? '<span></span>' : icon('clock', 20)}</span>
      ${event?.deck ? `<button type="button" class="live-copy" data-deck="${event.deck}"></button>` : '<div class="live-copy"></div>'}
      ${event ? `<a class="live-map" href="${mapsUrl(venues[event.venue])}" target="_blank" rel="noopener noreferrer">${icon('pin', 17)} <span>Open in Maps</span> ${icon('upRight', 13)}</a>` : ''}
      ${state === 'now' ? '<span class="live-progress" aria-hidden="true"></span>' : ''}
    </div>`;
  }
  const copy = root.querySelector('.live-copy');
  if (copy.dataset.headline !== headline || copy.dataset.sub !== sub) {
    copy.dataset.headline = headline;
    copy.dataset.sub = sub;
    copy.innerHTML = `<strong>${headline}</strong><small>${sub}</small>`;
  }
  root.style.setProperty('--live-progress', `${progress * 100}%`);
}

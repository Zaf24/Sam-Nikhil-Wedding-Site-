import { decks, events, venues } from '../content/events.js';
import { timeRange } from '../lib/time.js';
import { createFx } from '../lib/fx.js';
import { asset, icon, motif } from './art.js';

const loadInteraction = import.meta.glob('../interactions/*.js');
const interactive = 'button, a, input, select, textarea, label, [data-interaction]';
const coverDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', day: 'numeric', month: 'short',
});

export function attachStory(dialog, { action, store, now, reducedMotion, tick }) {
  dialog.innerHTML = `<div class="story-shell">
    <button type="button" class="skip-link" data-action="prev">Previous card</button>
    <button type="button" class="skip-link" data-action="next">Next card</button>
    <header class="story-header">
      <div class="story-progress" aria-hidden="true"></div>
      <div class="story-topline">
        <div><p class="eyebrow">The wedding weekend</p><p id="story-name"></p></div>
        <div class="story-tools">
          <button type="button" class="pill mode" data-sheet="mode">${icon('book', 17)} <span data-mode-label></span></button>
          <button type="button" class="round-button" data-action="close" aria-label="Close story">${icon('close')}</button>
        </div>
      </div>
    </header>
    <div class="story-stage">
      <div class="story-swipe-preview" aria-hidden="true"></div>
      <div class="story-scroll" tabindex="0"><article class="story-card"></article></div>
    </div>
    <div class="story-nav">
      <button type="button" class="pill" data-action="prev">${icon('back', 17)} Back</button>
      <span data-card-count aria-hidden="true"></span>
      <button type="button" class="pill story-next" data-action="next">Next ${icon('arrow', 17)}</button>
    </div>
    <div class="story-live" data-now></div>
    <div class="sr-only" role="status" aria-live="polite"></div>
  </div>
  <p class="toast" data-toast role="status"></p>`;
  const shell = dialog.querySelector('.story-shell');
  const stage = dialog.querySelector('.story-stage');
  const article = dialog.querySelector('.story-card');
  const scroll = dialog.querySelector('.story-scroll');
  const preview = dialog.querySelector('.story-swipe-preview');
  const status = dialog.querySelector('[role=status]');
  let releaseInteraction = null;
  let transition;
  let rendered;

  function cleanup() {
    releaseInteraction?.();
    releaseInteraction = null;
  }

  function show(view) {
    const { deck, visible, card, direction, mode, onExpand } = view;
    const old = rendered;
    const position = visible.indexOf(card);
    const event = events.find(item => item.deck === deck.id);
    const venue = event ? venues[event.venue] : null;
    const cover = card.type === 'cover';
    const focused = document.activeElement;
    const focusCard = article.contains(focused);
    const opening = !dialog.open;
    const changed = old?.card !== card || opening;
    const drape = !opening && old?.deck !== deck && !reducedMotion && direction;
    transition?.finish();
    let outgoing;
    if (drape) {
      outgoing = document.createElement('div');
      outgoing.dataset.scroll = scroll.scrollTop;
      outgoing.className = 'story-scroll story-outgoing';
      outgoing.dataset.theme = old.deck.id;
      outgoing.inert = true;
      outgoing.innerHTML = article.outerHTML;
      outgoing.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      stage.append(outgoing);
    }

    rendered = view;
    dialog.dataset.theme = deck.id;
    dialog.querySelector('#story-name').textContent = deck.title;
    dialog.querySelector('[data-mode-label]').textContent = mode === 'full' ? 'Full guide' : 'Essentials';
    dialog.querySelector('.story-progress').innerHTML = visible.map((_, n) =>
      `<span class="${n < position ? 'complete' : n === position ? 'current' : ''}"></span>`).join('');
    dialog.querySelector('[data-card-count]').textContent = `${String(position + 1).padStart(2, '0')} / ${String(visible.length).padStart(2, '0')}`;
    dialog.querySelectorAll('[data-action=prev]').forEach(button => { button.disabled = position === 0; });
    const next = dialog.querySelector('.story-nav [data-action=next]');
    next.innerHTML = `${card.id === 'weekend' ? 'Back to the weekend' : position === visible.length - 1 ? 'Next story' : 'Next'} ${icon('arrow', 17)}`;

    if (changed) {
      cleanup();
      article.className = `story-card${cover ? ' cover-card' : ''}`;
      const art = deck.id === 'start'
        ? `<img src="${asset('under-the-veil.webp')}" width="207" height="138" alt="Sam and Nikhil under a wedding veil">`
        : motif(deck.id, true);
      const tools = event && cover ? `<div class="story-logistics">
          <span>${icon('clock', 17)} ${coverDate.format(new Date(event.start))} · ${timeRange(event)}</span>
          <span>${icon('pin', 17)} ${venue.name}</span>
          ${event.note ? `<strong>${event.note}</strong>` : ''}
          ${event.dress && !card.body.toLowerCase().includes(event.dress.toLowerCase()) ? `<span>${event.dress}</span>` : ''}
        </div>
        <div class="story-actions">
          <button type="button" class="pill" data-sheet="maps" data-event="${event.id}">${icon('pin', 17)} ${deck.id === 'anand' ? 'Maps & Waze' : 'Open in Maps'}</button>
          <button type="button" class="pill" data-sheet="calendar" data-event="${event.id}">${icon('calendar', 17)} Add to calendar</button>
        </div>` : '';
      article.innerHTML = `${cover ? `<div class="cover-art ${deck.id === 'start' ? 'cover-photo' : ''}">${art}</div>` : ''}
        <div class="story-text">
          <p class="eyebrow">${card.yourJob ? '<span class="job-badge">Your job</span>' : `<span class="diamond"></span> ${cover ? 'The guest guide' : deck.title}`}</p>
          <h2 tabindex="-1">${card.title}</h2>
          ${card.body ? `<p class="card-copy">${card.body}</p>` : ''}
          ${tools}
          ${card.id === 'contacts' ? `<button type="button" class="pill" data-sheet="contacts">${icon('phone', 17)} Who to call</button>` : ''}
          ${card.interaction ? '<div data-interaction></div>' : ''}
          <div class="story-expand"></div>
        </div>`;
      scroll.scrollTop = 0;
      const moduleLoader = loadInteraction[`../interactions/${card.interaction}.js`];
      if (moduleLoader) {
        const area = article.querySelector('[data-interaction]');
        let cancelled = false;
        let instance;
        const fx = createFx();
        releaseInteraction = () => {
          cancelled = true;
          instance?.destroy();
          fx.destroy();
        };
        moduleLoader().then(module => {
          if (!cancelled) instance = module.mount(area, { now, store, fx, reducedMotion, onDone() {} });
        }).catch(error => {
          if (!cancelled) {
            area.textContent = 'This activity is unavailable. You can still read the story and continue.';
            console.error(error);
          }
        });
      }
    }

    article.querySelector('.story-expand').innerHTML = onExpand
      ? `<button type="button" class="pill" data-action="expand">Show more about this ${icon('arrow', 17)}</button>` : '';
    if (opening) {
      dialog.showModal();
      dialog.querySelector('[data-action=close]').focus({ preventScroll: true });
    } else if (changed && (focusCard || focused?.matches(':disabled'))) {
      article.querySelector('h2').focus({ preventScroll: true });
    }
    status.textContent = `${deck.title}, card ${position + 1} of ${visible.length}`;
    if (outgoing) {
      const offset = direction > 0 ? 1 : -1;
      const timing = { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' };
      outgoing.scrollTop = Number(outgoing.dataset.scroll);
      outgoing.style.transformOrigin = offset > 0 ? 'left center' : 'right center';
      scroll.style.transformOrigin = offset > 0 ? 'right center' : 'left center';
      const previous = outgoing.animate([{ transform: 'rotateY(0)' }, { transform: `translateX(${-offset * 100}%) rotateY(${offset * 90}deg)` }], timing);
      const incoming = scroll.animate([{ transform: `translateX(${offset * 100}%) rotateY(${-offset * 90}deg)` }, { transform: 'rotateY(0)' }], timing);
      transition = { finish: () => { previous.cancel(); incoming.cancel(); outgoing.remove(); } };
      previous.onfinish = () => outgoing.remove();
    } else if (changed && !opening) {
      scroll.animate([{ opacity: 0.9 }, { opacity: 1 }], { duration: reducedMotion ? 200 : 300 });
    }
    tick();
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    action('close');
  });
  dialog.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.target.closest('input, textarea, select, [data-interaction], [contenteditable]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      action(event.key === 'ArrowLeft' ? 'prev' : 'next');
    }
  });

  let start, hold;
  let suppressClickUntil = 0;
  function stopHold() {
    clearTimeout(hold);
    shell.classList.remove('reading');
  }
  function reset() {
    stopHold();
    preview.hidden = true;
    scroll.style.removeProperty('transform');
    scroll.style.removeProperty('transform-origin');
  }
  function begin(event) {
    if (!event.isPrimary || event.target.closest(interactive) || event.button !== 0) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now(), scroll: scroll.scrollTop };
    hold = setTimeout(() => {
      if (!start) return;
      shell.classList.add('reading');
      start.held = true;
    }, 420);
  }
  function move(event) {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 10) stopHold();
    if (reducedMotion || Math.abs(dx) < 12 || Math.abs(dx) <= Math.abs(dy)) return;
    const list = Object.values(decks);
    const nextDeck = list[list.indexOf(rendered.deck) + (dx < 0 ? 1 : -1)];
    if (!nextDeck) {
      reset();
      return;
    }
    const distance = Math.min(Math.abs(dx) / stage.clientWidth, 0.5);
    scroll.style.transformOrigin = dx < 0 ? 'left center' : 'right center';
    scroll.style.transform = `translateX(${dx * 0.22}px) rotateY(${(dx < 0 ? 1 : -1) * distance * 65}deg)`;
    preview.hidden = false;
    preview.dataset.theme = nextDeck.id;
    if (preview.dataset.deck !== nextDeck.id) {
      preview.dataset.deck = nextDeck.id;
      preview.innerHTML = `${motif(nextDeck.id, true)}<strong>${nextDeck.title}</strong>`;
    }
  }
  function end(event) {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const elapsed = performance.now() - start.t;
    const dragged = Math.abs(dx) + Math.abs(dy) > 12 || start.held;
    const atTop = start.scroll <= 2 && scroll.scrollTop <= 2;
    if (dragged) suppressClickUntil = performance.now() + 400;
    reset();
    start = null;
    if (Math.abs(dx) > Math.abs(dy) * 1.25 && Math.abs(dx) > stage.clientWidth * 0.35) {
      action(dx < 0 ? 'next-deck' : 'prev-deck');
    } else if (atTop && dy > 80 && dy > Math.abs(dx) * 1.25 && elapsed < 900) {
      action('close');
    }
  }
  scroll.addEventListener('pointerdown', begin);
  scroll.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  scroll.addEventListener('pointercancel', event => {
    if (event.pointerId !== start?.id) return;
    reset();
    start = null;
  });
  // Native vertical scrolling may cancel Pointer Events; a downward swipe at the top still closes.
  let vertical;
  scroll.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) {
      vertical = null;
      reset();
      start = null;
      return;
    }
    if (event.target.closest(interactive)) return;
    const { identifier, clientX, clientY } = event.touches[0];
    vertical = scroll.scrollTop <= 2 ? { identifier, clientX, clientY, t: performance.now() } : null;
  }, { passive: true });
  scroll.addEventListener('touchend', event => {
    const touch = vertical && [...event.changedTouches].find(item => item.identifier === vertical.identifier);
    if (touch && dialog.open && scroll.scrollTop <= 2) {
      const { clientX, clientY } = touch;
      const dy = clientY - vertical.clientY;
      if (dy > 80 && dy > Math.abs(clientX - vertical.clientX) * 1.25 && performance.now() - vertical.t < 900) {
        suppressClickUntil = performance.now() + 400;
        action('close');
      }
    }
    vertical = null;
  }, { passive: true });
  scroll.addEventListener('touchcancel', () => { vertical = null; });
  scroll.addEventListener('click', event => {
    if (event.target.closest(interactive) || performance.now() < suppressClickUntil || getSelection()?.toString()) return;
    const { left, width } = scroll.getBoundingClientRect();
    action(event.clientX < left + width / 3 ? 'prev' : 'next');
  });
  preview.hidden = true;
  return {
    show,
    close() {
      cleanup();
      reset();
      start = null;
      vertical = null;
      transition?.finish();
      rendered = null;
      if (dialog.open) dialog.close();
    },
  };
}

import '@fontsource/fraunces/latin-600.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './styles/tokens.css';
import './styles/site.css';
import './styles/story.css';
import './interactions/styles.css';
import { decks } from './content/events.js';
import { malaysiaClock, malaysiaDay } from './lib/time.js';
import { session, store } from './lib/store.js';
import { DAYS, homeMarkup, showDay, updateNow, updateSunday } from './ui/home.js';
import { attachSheet } from './ui/sheets.js';
import { attachStory } from './ui/story.js';

const now = malaysiaClock();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const home = document.querySelector('#home');
const storyDialog = document.querySelector('#story');
const sheetDialog = document.querySelector('#sheet');
const orderedDecks = Object.values(decks);
let mode = store.get('sn_mode', null);
let customDeck;
let route;
let deckOpener;
let selectedDay;
let lastDay = malaysiaDay(now());
let closing = false;
let toastTimer;

const guideMode = () => mode === 'essentials' ? 'essentials' : 'full';
home.innerHTML = homeMarkup();
const story = attachStory(storyDialog, { action, store, now, reducedMotion, tick });
const sheet = attachSheet(sheetDialog, { getMode: guideMode, setMode, toast });

function toast(text, dialog) {
  const liveToast = document.querySelector('#toast');
  let node = liveToast;
  if (dialog?.open) {
    node = dialog.querySelector('.sheet-toast') ?? document.createElement('p');
    node.className = 'sheet-toast';
    node.setAttribute('role', 'status');
    if (!node.isConnected) dialog.append(node);
  }
  liveToast.textContent = '';
  clearTimeout(toastTimer);
  node.textContent = text;
  toastTimer = setTimeout(() => { node.textContent = ''; }, 3500);
}

function tick() {
  const instant = now();
  const today = malaysiaDay(instant);
  if (today !== lastDay && selectedDay === undefined) {
    showDay(home, Math.max(0, DAYS.findIndex(day => day.date === today)));
  }
  lastDay = today;
  updateSunday(home, instant);
  for (const dock of document.querySelectorAll('[data-now]')) updateNow(dock, instant);
}

function selectDay(index, focus) {
  selectedDay = index;
  showDay(home, index);
  if (focus) document.querySelector(`#day-${index}`).focus();
}

function parseHash() {
  const match = /^#\/e\/([a-z0-9-]+)(?:\/([1-9]\d*))?\/?$/.exec(location.hash);
  if (!match || !Object.hasOwn(decks, match[1])) return null;
  const deck = decks[match[1]];
  return { deck, index: match[2] ? Number(match[2]) - 1 : 0 };
}

function applyRoute(direction = 0) {
  closing = false;
  const parsed = parseHash();
  if (!parsed) {
    if (route) {
      if (sheetDialog.open) sheetDialog.close();
      story.close();
      route = null;
      customDeck = undefined;
      document.body.classList.remove('story-open');
      const start = home.querySelector('.start-card');
      if (deckOpener === start && start.hidden) document.querySelector('#weekend').focus({ preventScroll: true });
      else if (deckOpener?.isConnected && !deckOpener.hidden) deckOpener.focus({ preventScroll: true });
      else document.querySelector('#weekend').focus({ preventScroll: true });
      deckOpener = null;
    }
    return;
  }
  const { deck } = parsed;
  if (!route && !deckOpener && history.state?.snDeck) {
    deckOpener = [...home.querySelectorAll('.event-grid[data-deck]')]
      .find(button => button.dataset.deck === history.state.snDeck);
  }
  if (customDeck !== deck.id) customDeck = undefined;
  const effective = customDeck ? 'full' : guideMode();
  const visible = deck.cards.filter(card => effective === 'full' || card.depth === 'essential');
  const originalIndex = Number.isSafeInteger(parsed.index) && parsed.index < deck.cards.length ? parsed.index : 0;
  const card = visible.find(item => deck.cards.indexOf(item) === originalIndex)
    ?? visible.findLast(item => deck.cards.indexOf(item) < originalIndex)
    ?? visible[0];
  const index = deck.cards.indexOf(card);
  if (index !== parsed.index) writeRoute(deck, index);
  if (route?.deck === deck && route?.card === card && route?.mode === effective) return;
  route = { deck, card, visible, mode: effective };
  session.set(`sn_card_${deck.id}`, card.id);
  if (deck.id === 'start') {
    store.set('sn_started', true);
    home.querySelector('.start-card').hidden = true;
    home.querySelector('[data-start-again]').hidden = false;
  }
  document.body.classList.add('story-open');
  story.show({ ...route, direction, onExpand: effective === 'essentials'
    && card === visible.at(-1) && deck.cards.some(item => item.depth === 'deep') });
}

function writeRoute(deck, index, push = false) {
  const state = push ? { ...history.state, snStory: true, snDeck: deck.id } : history.state;
  history[push ? 'pushState' : 'replaceState'](state, '', `#/e/${deck.id}${index ? `/${index + 1}` : ''}`);
}

function openDeck(id, cardId, opener, { cover = false, direction = 0 } = {}) {
  if (!Object.hasOwn(decks, id) || closing) return;
  const deck = decks[id];
  const desired = cardId ?? (!cover ? session.get(`sn_card_${id}`, null) : null);
  const index = Math.max(0, deck.cards.findIndex(card => card.id === desired));
  if (!route) deckOpener = opener ?? document.activeElement;
  writeRoute(deck, index, !route);
  applyRoute(direction);
}

function action(command) {
  if (!route || sheetDialog.open || closing) return;
  const { deck, card, visible } = route;
  const i = visible.indexOf(card);
  if (command === 'close' || (card.id === 'weekend' && command === 'next')) {
    closing = true;
    if (history.state?.snStory) history.back();
    else {
      history.replaceState(null, '', '#/');
      applyRoute();
    }
  } else if (command === 'expand') {
    customDeck = deck.id;
    openDeck(deck.id, deck.cards.find(item => item.depth === 'deep')?.id);
    storyDialog.querySelector('.story-card h2')?.focus({ preventScroll: true });
  } else if ((command === 'prev' && i > 0) || (command === 'next' && i < visible.length - 1)) {
    openDeck(deck.id, visible[i + (command === 'prev' ? -1 : 1)].id);
  } else if (['prev-deck', 'next-deck', 'next'].includes(command)) {
    const direction = command === 'prev-deck' ? -1 : 1;
    const adjacent = orderedDecks[orderedDecks.indexOf(deck) + direction];
    if (adjacent) openDeck(adjacent.id, null, null, { cover: true, direction });
  }
}

function setMode(choice) {
  if (choice !== 'full' && choice !== 'essentials') return;
  mode = choice;
  customDeck = undefined;
  store.set('sn_mode', mode);
  home.querySelector('[data-mode-label]').textContent = choice === 'full' ? 'Full guide' : 'Essentials';
  applyRoute();
}

function goToSchedule() {
  const section = document.querySelector('#weekend');
  section.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
}

document.addEventListener('click', event => {
  const target = event.target.closest('button, a');
  if (!target || target.disabled) return;
  if (target.classList.contains('skip-link') && target.matches('a')) {
    event.preventDefault();
    goToSchedule();
  } else if (target.dataset.day !== undefined) {
    selectDay(Number(target.dataset.day));
  } else if (target.dataset.sheet) {
    sheet.open(target.dataset.sheet, target.dataset.event);
  } else if (target.dataset.deck) {
    openDeck(target.dataset.deck, target.dataset.card, target);
  } else if (target.dataset.action === 'schedule') {
    goToSchedule();
  } else if (target.dataset.action) {
    action(target.dataset.action);
  }
});

document.querySelector('.day-tabs').addEventListener('keydown', event => {
  const tab = event.target.closest('[data-day]');
  if (!tab) return;
  const index = Number(tab.dataset.day);
  const next = { ArrowRight: (index + 1) % DAYS.length, ArrowLeft: (index + DAYS.length - 1) % DAYS.length,
    Home: 0, End: DAYS.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  selectDay(next, true);
});

const started = store.get('sn_started', false) === true;
home.querySelector('.start-card').hidden = started;
home.querySelector('[data-start-again]').hidden = !started;
home.querySelector('[data-mode-label]').textContent = guideMode() === 'full' ? 'Full guide' : 'Essentials';
showDay(home, Math.max(0, DAYS.findIndex(day => day.date === lastDay)));
tick();
applyRoute();
if (mode !== 'full' && mode !== 'essentials') sheet.open('mode', undefined, { firstVisit: true });
window.addEventListener('hashchange', () => applyRoute());
window.addEventListener('popstate', () => applyRoute());
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
setInterval(tick, 30_000);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const alreadyControlled = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).then(async registration => {
    if (!alreadyControlled && !registration.active) {
      await navigator.serviceWorker.ready;
      if (!store.get('sn_offline', false)) {
        store.set('sn_offline', true);
        toast('Saved for offline');
      }
    }
  }).catch(error => console.warn('Offline cache unavailable.', error));
}

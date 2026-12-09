import { done, setup } from './shared.js'

const start = Date.parse('2026-12-12T13:00:00+08:00')
const minutes = 150
const key = 'sn_henna_at'
const hand = 'M73 166c-6-20-19-33-29-45-8-10 2-20 11-13l18 13-7-74c-1-12 13-14 16-2l10 48-3-69c0-12 15-13 16 0l6 65 6-62c2-12 16-10 16 2l-4 64 12-45c4-11 17-6 14 5l-13 73c-3 15-9 24-9 40Z'

function limited(value) {
  return Math.max(0, Math.min(minutes, value))
}

function timeText(offset) {
  const minute = (offset % 60).toString().padStart(2, '0')
  return `0${13 + Math.floor(offset / 60)}`.slice(-2) + `:${minute}`
}

function stain(hours) {
  const t = Math.max(0, Math.min(1, hours / 24))
  const mix = t * t * (3 - 2 * t)
  return `rgb(${[229, 138, 58].map((c, i) => Math.round(c + ([92, 31, 14][i] - c) * mix)).join(', ')})`
}

export function mount(el, ctx) {
  const id = 'sn-henna-time'
  const ui = setup(el, 'henna', `<svg class="sn-illustration" viewBox="0 0 200 174" aria-hidden="true">
    <path d="${hand}" fill="#f3c6a0" stroke="#ad7854" stroke-width="2"/>
    <g class="sn-henna-ink" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M75 64l12 12-8-2 8 11m9-52 8 6-7 5 8 5-7 5 8 5-7 6 8 7m16-39 6 6-8 7 6 6-8 7 6 7-8 9m26-15 6 5-11 6 7 6-10 7m-81 31 12 3 2 6 9 2"/>
      <path d="M109 88q27 3 25 23-2 21-24 23-24 2-26-16-3-19 19-24 17-3 23 11 5 12-7 18-11 7-19-2-9-9 0-17 7-7 16 0 6 6 0 11-7 6-10-1"/>
      <path d="M83 146q24-9 52-2m-48 8q18 5 45 0m-44 8 9-5 10 5 10-5 12 5"/>
      <path d="M82 124q-7 6 1 11 6-4-1-11m50 3q7-4 7 3-4 7-7-3m-52-30q9-2 10 5-8 4-10-5m44-7q3-9 10-6 2 8-10 6"/>
    </g></svg>
    <label for="${id}">When did you get your henna? <small>(Saturday, Malaysia time)</small></label>
    <div class="sn-controls"><input type="time" id="${id}" min="13:00" max="15:30" required>
    <button class="sn-btn" type="button">Set time</button></div>
    <p class="sn-henna-age" role="status"></p>
    <p>Leave the paste on as long as you can. Darkest by tomorrow morning, just in time for the weddings.</p>
    <p>Legend says the darker the stain, the deeper the love.</p>`)
  const input = ui.pick('input')
  const saved = ctx.store.get(key, null)
  let at = start + limited(Math.floor(((Number.isFinite(saved) ? saved : +ctx.now()) - start) / 60000)) * 60000
  input.value = timeText((at - start) / 60000)

  function render() {
    const hours = Math.max(0, (+ctx.now() - at) / 3600000)
    ui.root.style.setProperty('--sn-stain', stain(hours))
    const label = hours < 1 ? 'Fresh stain' : hours >= 24 ? 'Fully developed stain' : `${Math.floor(hours)} hours since application`
    if (ui.pick('.sn-henna-age').textContent !== label) ui.pick('.sn-henna-age').textContent = label
  }
  function save() {
    if (!input.value) {
      input.reportValidity()
      return
    }
    const [hour, minute] = input.value.split(':').map(Number)
    const offset = limited((hour - 13) * 60 + minute)
    at = start + offset * 60000
    input.value = timeText(offset)
    ctx.store.set(key, at)
    render()
    done(ctx)
  }
  if (!Number.isFinite(saved)) ctx.store.set(key, at)
  ui.on(input, 'change', save)
  ui.on(ui.pick('button'), 'click', save)
  const timer = setInterval(render, 60000)
  render()
  return { destroy() { clearInterval(timer); ui.destroy() } }
}

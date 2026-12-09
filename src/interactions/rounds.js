import { mount as mountElements, vows } from './elements.js'
import { done, setup } from './shared.js'

const key = 'sn_fire_rounds'
const phases = ['As individuals', 'As a couple', 'Before the elements']
const captions = [
  'Rounds 1 to 3: we walk separately, as two individuals.',
  'Rounds 4 to 6: after the thali is tied, we walk together as a married couple.',
  vows,
]
const radius = 88
const circle = 2 * Math.PI
const marker = (name) => `<g data-marker="${name}"><circle r="10"/><text text-anchor="middle" y="4">${name}</text></g>`

export function mount(el, ctx) {
  const ui = setup(el, 'rounds', `<ol class="sn-phases" aria-label="Three phases of the ceremony">${phases.map((phase) =>
    `<li>${phase}</li>`).join('')}</ol>
    <svg class="sn-illustration sn-rounds-circle" viewBox="0 0 300 250" aria-hidden="true">
      <circle cx="150" cy="120" r="${radius}" fill="none" stroke="currentColor" opacity=".36" stroke-width="2" stroke-dasharray="3 7"/>
      <circle class="sn-round-arc" cx="150" cy="120" r="${radius}" pathLength="1" transform="rotate(-90 150 120)" fill="none" stroke="#b65c37" stroke-width="3"/>
      <path d="M127 144h46l-6 10h-34Z" fill="#94613f"/><path d="M150 91c15 12 4 22 17 29 9 23-25 34-33 11-2-9 4-16 7-24 0 8 4 11 5 13 3-10 10-17 4-29Z" fill="#d47c3e"/>
      <path d="M152 119c-2 7 11 12 4 20-6 5-12-1-11-6 1-4 5-8 7-14Z" fill="#ffce71"/>
      ${marker('N')}${marker('S')}
    </svg>
    <label class="sn-round-label" for="sn-round-range">Rounds around the sacred fire</label>
    <input id="sn-round-range" type="range" min="0" max="9" step="${ctx.reducedMotion ? 1 : .05}">
    <p class="sn-counter"></p>
    <button class="sn-btn" type="button">Next round</button>
    <p role="status" class="sn-status"></p><div class="sn-round-elements" hidden></div>`)
  const slider = ui.pick('input')
  const button = ui.pick('button')
  const markers = [ui.pick('[data-marker=S]'), ui.pick('[data-marker=N]')]
  const pills = [...ui.root.querySelectorAll('.sn-phases li')]
  const host = ui.pick('.sn-round-elements')
  const saved = ctx.store.get(key, 0)
  let value = Number.isFinite(saved) ? Math.min(9, Math.max(0, saved)) : 0
  if (ctx.reducedMotion) value = Math.round(value)
  let wheel

  function render() {
    const round = Math.ceil(value)
    const phase = round <= 3 ? 0 : round <= 6 ? 1 : 2
    pills.forEach((pill, i) => {
      if (i === phase) pill.setAttribute('aria-current', 'step')
      else pill.removeAttribute('aria-current')
    })
    const counter = `Round ${round} of 9`
    ui.pick('.sn-counter').textContent = counter
    if (ui.pick('[role=status]').textContent !== captions[phase]) ui.pick('[role=status]').textContent = captions[phase]
    slider.value = value
    slider.setAttribute('aria-valuetext', counter)
    button.textContent = value === 9 ? 'Start again' : 'Next round'
    const angle = value * circle
    markers.forEach((marker, index) => {
      const a = angle - (index ? (phase === 0 ? .55 : .16) : 0)
      marker.setAttribute('transform', `translate(${150 + radius * Math.sin(a)},${120 - radius * Math.cos(a)})`)
    })
    const arc = ui.pick('.sn-round-arc')
    const progress = value ? value % 1 || 1 : 0
    arc.setAttribute('stroke-dasharray', `${progress} 1`)
    arc.style.visibility = ctx.reducedMotion ? 'hidden' : 'visible'
    host.hidden = phase !== 2
    if (phase === 2) wheel ??= mountElements(host, ctx, { embedded: true })
    else if (wheel) {
      wheel.destroy()
      wheel = undefined
    }
  }
  function update(next) {
    const complete = next === 9 && value !== 9
    value = next
    ctx.store.set(key, value)
    render()
    if (complete) done(ctx)
  }
  ui.on(slider, 'input', () => update(slider.valueAsNumber))
  ui.on(button, 'click', () => update(value === 9 ? 0 : Math.floor(value) + 1))
  render()
  return { destroy() { wheel?.destroy(); ui.destroy() } }
}

import { burst, center, done, setup, status, svgPoint } from './shared.js'

const key = 'sn_henna_heart'
const petals = Array.from({ length: 16 }, (_, i) =>
  `<path transform="rotate(${i * 22.5} 150 100)" d="M150 80q-29-28 0-51 29 23 0 51m0-14q-9-13 0-25 9 12 0 25"/>`
).join('')

export function mount(el, ctx) {
  const ui = setup(el, 'heart', `<svg class="sn-illustration sn-heart-pattern" viewBox="0 0 300 200" aria-hidden="true">
    <rect x="3" y="3" width="294" height="194" rx="28" fill="#ecc29d" stroke="#b87752" stroke-width="2"/>
    <g fill="none" stroke="#813e27" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="13" y="13" width="274" height="174" rx="21" stroke-dasharray="2 4"/>
      ${petals}
      <circle cx="150" cy="100" r="20"/><circle cx="150" cy="100" r="12" stroke-dasharray="2 4"/>
      <path d="M82 34C4 18 18 115 56 93c18-11 0-41-16-26-10 10 5 19 9 10m35-32C23 38 14 67 22 107m62 9C24 102 20 163 51 171s31-31 13-34c-14-2-16 16-6 17m25-52c-50 13-67 36-51 59m187-127c74-16 64 74 31 64-24-7-10-42 9-30 12 8 1 19-6 11m-34-34c62-7 72 24 61 60m-64 12c58-18 71 30 48 50-17 17-44-13-25-24 13-8 22 10 12 15"/>
      <path d="M85 155q-14 3-10 16 15 1 10-16Zm-50-47q-15-6-15 9 13 3 15-9Zm46-51q-15-9-15 5 12 4 15-5Zm147 2q-15-7-15 8 14 3 15-8Zm43 56q-13-8-16 5 12 7 16-5Zm-58 48q-7 15 9 17 2-13-9-17Z"/>
      <path d="M87 176q63-19 126 0M87 24q63 19 126 0" stroke-dasharray="1 4"/>
      <path class="sn-heart-target" d="M232 129c-13-6-9-14-4-13 3 0 4 4 4 4s2-4 5-4c5-1 8 7-5 13Z"/>
    </g>
    <rect class="sn-heart-hint" x="151" y="101" width="144" height="94" rx="14" fill="none" stroke="#863255" stroke-width="3" stroke-dasharray="5 5" visibility="hidden"/>
    <circle class="sn-heart-ripple" r="11" fill="none" stroke="#813e27" stroke-width="2" opacity="0"/>
  </svg>
  <p>Can you spot the tiny heart in the henna?</p>
  <div class="sn-controls"><button type="button" class="sn-btn" data-hint hidden>Hint</button>
  <button type="button" class="sn-btn" data-reveal>Show me</button></div>${status}`)
  const svg = ui.pick('svg')
  const target = ui.pick('.sn-heart-target')
  const hint = ui.pick('[data-hint]')
  const reveal = ui.pick('[data-reveal]')
  const ripple = ui.pick('.sn-heart-ripple')
  const message = ui.pick('[role=status]')
  let found = ctx.store.get(key, false) === true
  let timer
  let animation

  function render() {
    target.classList.toggle('is-found', found)
    if (found) {
      hint.hidden = true
      reveal.setAttribute('aria-disabled', 'true')
      ui.pick('.sn-heart-hint').setAttribute('visibility', 'hidden')
      message.textContent = 'There’s the hidden heart!'
    }
  }
  function solve() {
    if (found) return
    clearTimeout(timer)
    found = true
    ctx.store.set(key, true)
    render()
    burst(ctx, target, ['sparkle'], 16, 750)
    done(ctx)
  }
  if (!found) timer = setTimeout(() => { hint.hidden = false }, 30000)
  ui.on(hint, 'click', () => {
    ui.pick('.sn-heart-hint').setAttribute('visibility', 'visible')
    message.textContent = 'Look in the lower-right quarter of the pattern.'
  })
  ui.on(reveal, 'click', solve)
  ui.on(svg, 'click', (event) => {
    if (found) return
    const { x, y } = center(target)
    if (Math.hypot(event.clientX - x, event.clientY - y) <= 28) {
      solve()
    } else {
      const point = svgPoint(svg, event)
      ripple.setAttribute('cx', point.x)
      ripple.setAttribute('cy', point.y)
      animation?.cancel()
      if (!ctx.reducedMotion) {
        animation = ripple.animate?.([{ opacity: .7, r: '4px' }, { opacity: 0, r: '14px' }], 400)
      }
      if (message.textContent === '') message.textContent = 'Not quite. Try another part of the pattern.'
    }
  })
  render()
  return { destroy() { clearTimeout(timer); animation?.cancel(); ui.destroy() } }
}

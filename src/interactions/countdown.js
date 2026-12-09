import { done, setup } from './shared.js'

const day = Date.parse('2026-12-12T00:00:00+08:00')
const seat = Date.parse('2026-12-12T18:20:00+08:00')
const end = Date.parse('2026-12-12T23:30:00+08:00')

export function mount(el, ctx) {
  const ui = setup(el, 'countdown', `<svg class="sn-clock" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="33" r="25" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M32 13v4m20 16h-4M32 53v-4M12 33h4m16-13v13l8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <circle cx="32" cy="33" r="3" fill="currentColor"/></svg>
    <p>Get seated by <time datetime="2026-12-12T18:20:00+08:00">6:20 PM Malaysia time</time>.</p>
    <p class="sn-countdown-time" role="timer" aria-hidden="true"></p>
    <p class="sn-status" role="status"></p><button class="sn-btn" type="button">Check time</button>`)
  const display = ui.pick('[role=timer]')
  const message = ui.pick('[role=status]')
  let interval
  let wasCounting
  function render(announce = false) {
    const now = +ctx.now()
    let remaining = ''
    let caption
    if (now < day) {
      caption = 'The countdown starts on Saturday, 12 December.'
    } else if (now < seat) {
      const seconds = Math.ceil((seat - now) / 1000)
      const hours = Math.floor(seconds / 3600)
      const minutes = Math.floor(seconds / 60) % 60
      remaining = `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
      caption = announce ? `${hours} hours, ${minutes} minutes and ${seconds % 60} seconds until seating.` : 'Until seating'
    } else if (now < end) {
      caption = 'It’s time to be seated! The Sangeet is under way.'
    } else {
      caption = 'The Sangeet has ended.'
    }
    if (display.textContent !== remaining) display.textContent = remaining
    if ((announce || !remaining || wasCounting !== Boolean(remaining)) && message.textContent !== caption) message.textContent = caption
    wasCounting = Boolean(remaining)
    if (now >= end) clearInterval(interval)
  }
  ui.on(ui.pick('button'), 'click', () => { render(true); done(ctx) })
  interval = setInterval(render, 1000)
  render()
  return { destroy() { clearInterval(interval); ui.destroy() } }
}

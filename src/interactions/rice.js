import { burst, done, flowers, setup, status } from './shared.js'

function magnitude(vector) {
  const { x, y, z } = vector ?? {}
  return [x, y, z].every(Number.isFinite) ? Math.hypot(x, y, z) : null
}

export function mount(el, ctx) {
  const ui = setup(el, 'rice', `${flowers}<p>You'll be handed flowers and yellow rice before the ceremony. When the thali is tied, shower us with them. That's your blessing!</p>
    <div class="sn-controls"><button type="button" class="sn-btn" data-ready>Get ready</button>
    <button type="button" class="sn-btn" data-throw>Throw</button></div>${status}`)
  const message = ui.pick('[role=status]')
  const ready = ui.pick('[data-ready]')
  let alive = true
  let sensor
  let timer
  let lastShake = -Infinity
  let received = false
  function throwRice() {
    burst(ctx, ui.pick('svg'), ['marigold', 'rose', 'rice'], 100, 1450)
    if (navigator.vibrate) navigator.vibrate(30)
    message.textContent = 'Flowers and yellow rice — your blessing!'
    done(ctx)
  }
  function fallback() {
    sensor?.abort()
    ready.textContent = 'Motion unavailable'
    message.textContent = 'Use the Throw button to send your blessing.'
  }
  async function enable() {
    if (ready.getAttribute('aria-disabled') === 'true') return
    ready.setAttribute('aria-disabled', 'true')
    const motion = window.DeviceMotionEvent
    if (!motion) {
      fallback()
      return
    }
    try {
      if (typeof motion.requestPermission === 'function') {
        const permission = await motion.requestPermission()
        if (!alive) return
        if (permission !== 'granted') {
          fallback()
          return
        }
      }
    } catch {
      if (alive) fallback()
      return
    }
    if (!alive) return
    sensor = new AbortController()
    message.textContent = 'Shake your phone or use the Throw button.'
    ready.textContent = 'Ready to shake'
    window.addEventListener('devicemotion', (event) => {
      const linear = magnitude(event.acceleration)
      const gravity = magnitude(event.accelerationIncludingGravity)
      if (linear === null && gravity === null) return
      if (!received) clearTimeout(timer)
      received = true
      const strength = linear ?? Math.abs(gravity - 9.81)
      const time = performance.now()
      if (strength > 15 && time - lastShake >= 700) {
        lastShake = time
        throwRice()
      }
    }, { signal: sensor.signal, passive: true })
    timer = setTimeout(() => { if (!received) fallback() }, 2500)
  }
  ui.on(ready, 'click', enable)
  ui.on(ui.pick('[data-throw]'), 'click', throwRice)
  return { destroy() { alive = false; clearTimeout(timer); sensor?.abort(); ui.destroy() } }
}

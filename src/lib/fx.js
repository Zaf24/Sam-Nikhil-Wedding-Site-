const limit = 120
const palette = {
  marigold: ['#ffbd42', '#e88b22', '#ffcf5c'],
  rose: ['#d95574', '#f28da0', '#ae3659'],
  rice: ['#f3d16a', '#ffec9f', '#dfac44'],
  sparkle: ['#ffdc72', '#f7b83a', '#fff1aa'],
}

function draw(context, kind, size) {
  context.beginPath()
  if (kind === 'rice') {
    context.ellipse(0, 0, size * .29, size, 0, 0, Math.PI * 2)
  } else if (kind === 'sparkle') {
    context.moveTo(0, -size)
    context.quadraticCurveTo(size * .18, -size * .18, size, 0)
    context.quadraticCurveTo(size * .18, size * .18, 0, size)
    context.quadraticCurveTo(-size * .18, size * .18, -size, 0)
    context.quadraticCurveTo(-size * .18, -size * .18, 0, -size)
  } else {
    context.moveTo(0, size)
    context.bezierCurveTo(-size * 1.8, -size, -size * .75, -size * 1.6, 0, -size * .64)
    context.bezierCurveTo(size * .75, -size * 1.6, size * 1.8, -size, 0, size)
  }
  context.fill()
}

export function createFx(options = {}) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = typeof options === 'boolean' ? options : options.reducedMotion
  const particles = []
  let canvas
  let context
  let frame = null
  let width = 0
  let height = 0
  let scale = 1
  let disposed = false

  function clear() {
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
    particles.length = 0
    canvas?.remove()
    canvas = context = undefined
  }
  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    scale = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    context.setTransform(scale, 0, 0, scale, 0, 0)
  }
  function tick(time) {
    frame = null
    if (!canvas.isConnected || (canvas.parentElement?.matches('dialog') && !canvas.parentElement.open)) {
      clear()
      return
    }
    if (width !== window.innerWidth || height !== window.innerHeight ||
      scale !== Math.min(window.devicePixelRatio || 1, 2)) resize()
    context.clearRect(0, 0, width, height)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      const age = Math.max(0, time - p.start)
      const fraction = age / p.duration
      if (fraction >= 1) {
        particles.splice(i, 1)
        continue
      }
      const t = age / 1000
      const x = p.x + p.vx * t + Math.sin(p.spin * t) * 11 * t
      const y = p.y + p.vy * t + 240 * t * t
      context.save()
      context.translate(x, y)
      context.rotate(p.angle + p.spin * t)
      context.globalAlpha = Math.min(1, (1 - fraction) * 2.4)
      context.fillStyle = p.color
      draw(context, p.kind, p.size)
      context.restore()
    }
    if (particles.length) frame = requestAnimationFrame(tick)
    else clear()
  }
  function burst({ kinds = ['marigold'], count = 32, origin, duration = 1000 } = {}) {
    if (disposed || reduced || media.matches || document.hidden || !Array.isArray(kinds)) return
    const choices = kinds.filter((kind) => Object.hasOwn(palette, kind))
    const total = Math.min(limit - particles.length, Math.max(0, Math.floor(count)))
    if (!choices.length || !(total > 0) || !Number.isFinite(duration) || duration <= 0) return
    const dialogs = CSS.supports('selector(:modal)') ? 'dialog:modal' : 'dialog[open]'
    const modal = [...document.querySelectorAll(dialogs)].at(-1)
    const parent = modal ?? document.body
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.className = 'sn-fx'
      canvas.setAttribute('aria-hidden', 'true')
      Object.assign(canvas.style, {
        position: 'fixed', inset: '0', width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: '2147483647',
      })
      context = canvas.getContext('2d')
      if (!context) { clear(); return }
      resize()
    }
    if (canvas.parentElement !== parent) parent.append(canvas)
    const x = Number.isFinite(origin?.x) ? origin.x : width / 2
    const y = Number.isFinite(origin?.y) ? origin.y : height * .7
    const start = performance.now()
    for (let i = 0; i < total; i++) {
      const kind = choices[i % choices.length]
      const colors = palette[kind]
      particles.push({
        kind, x, y, start,
        color: colors[Math.floor(Math.random() * colors.length)],
        duration: duration * (.66 + Math.random() * .34),
        size: (kind === 'rice' ? 2 : 3) + Math.random() * 4,
        vx: (Math.random() - .5) * 560,
        vy: -(100 + Math.random() * 440),
        angle: Math.random() * Math.PI,
        spin: (Math.random() - .5) * 12,
      })
    }
    if (frame === null) frame = requestAnimationFrame(tick)
  }
  function onMotion() { if (media.matches) clear() }
  function onVisibility() { if (document.hidden) clear() }
  media.addEventListener('change', onMotion)
  document.addEventListener('visibilitychange', onVisibility)
  return {
    burst,
    destroy() {
      disposed = true
      media.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', onVisibility)
      clear()
    },
  }
}

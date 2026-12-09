import './styles.css'

export function setup(el, kind, markup) {
  const root = document.createElement('div')
  root.className = `sn-interaction sn-${kind}`
  root.innerHTML = markup
  el.append(root)
  const controller = new AbortController()
  return {
    root,
    pick: (selector) => root.querySelector(selector),
    on: (target, type, listener, options) => {
      target.addEventListener(type, listener, { ...options, signal: controller.signal })
    },
    destroy() {
      controller.abort()
      root.remove()
    },
  }
}

export const status = '<p class="sn-status" role="status"></p>'

export function done(ctx) {
  ctx.onDone?.()
}

export function readCount(ctx, key, max = Number.MAX_SAFE_INTEGER) {
  const value = ctx.store.get(key, 0)
  return Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0
}

export function center(el) {
  const rect = el.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

export function burst(ctx, el, kinds, count, duration = 950) {
  if (!ctx.reducedMotion) ctx.fx.burst({ kinds, count, origin: center(el), duration })
}

export function drag(on, handle, { move, drop, reset }) {
  let pointer = null
  on(handle, 'pointerdown', (event) => {
    if (pointer !== null || event.button !== 0 || !handle.getClientRects().length) return
    pointer = event.pointerId
    handle.setPointerCapture(pointer)
    move(event)
  })
  on(handle, 'pointermove', (event) => {
    if (event.pointerId === pointer) move(event)
  })
  on(handle, 'pointerup', (event) => {
    if (event.pointerId !== pointer) return
    pointer = null
    drop(event)
    reset()
  })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    on(handle, type, (event) => {
      if (event.pointerId !== pointer) return
      pointer = null
      reset()
    })
  }
}

export function svgPoint(svg, event) {
  const point = svg.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  return point.matrixTransform(svg.getScreenCTM().inverse())
}

export const flowers = `<svg class="sn-flowers" viewBox="0 0 170 100" aria-hidden="true">
  <path d="M37 74q38-19 49 17 10-48 53-50M85 90q-24-33-45-24m57 8q18 1 32-19"
    fill="none" stroke="#647342" stroke-width="3" stroke-linecap="round"/>
  <path d="M57 71q-29 5-35-20 21-4 35 20m46 4q6-19 29-19-6 15-29 19"
    fill="#81904e"/>
  <g fill="#e38a2c"><circle cx="45" cy="43" r="15"/><circle cx="30" cy="44" r="11"/>
    <circle cx="39" cy="30" r="10"/><circle cx="53" cy="31" r="10"/>
    <circle cx="57" cy="45" r="11"/><circle cx="44" cy="52" r="12"/></g>
  <circle cx="44" cy="42" r="8" fill="#a85419"/>
  <path d="M118 36c-16-2-15-23 0-22 8-11 24-5 25 6 14 5 10 20-1 24-11 8-21 2-24-8Z"
    fill="#c75570"/><path d="M135 19c-15-6-21 11-8 16 11 4 15-10 5-9" fill="none"
    stroke="#f8a5a9" stroke-width="3" stroke-linecap="round"/>
  <path d="M77 26q6-10 12-4-1 8-12 9m74 40q9-7 12 0-3 6-13 6M16 73q0-9 7-7 4 6-3 13"
    fill="#de7890"/>
</svg>`

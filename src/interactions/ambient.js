import { done, setup } from './shared.js'

const labels = {
  glow: ['Glow for the first dance', 'Turn off the glow'],
  lamp: ['Light your lamp', 'Put out the lamp'],
}

export function mountAmbient(el, ctx, kind) {
  const [start, stop] = labels[kind]
  const ui = setup(el, kind, `<div class="sn-ambient-preview" aria-hidden="true"></div>
    <button class="sn-btn" type="button" aria-expanded="false">${start}</button>`)
  const trigger = ui.pick('button')
  const dialog = el.closest('dialog, [role="dialog"]') ?? el
  let active

  async function lock(state) {
    if (!navigator.wakeLock || document.hidden || state.pending || state.lock) return
    state.pending = true
    try {
      const request = await navigator.wakeLock.request('screen')
      if (active !== state) {
        await request.release()
      } else {
        state.lock = request
        ui.on(request, 'release', () => { state.lock = null }, { once: true })
      }
    } catch { /* Optional, including when a browser or OS refuses the request. */ }
    finally { state.pending = false }
  }
  function close(restoreFocus) {
    if (!active) return
    const state = active
    active = null
    clearInterval(state.timer)
    state.events.abort()
    if (state.lock) state.lock.release().catch(() => {})
    state.overlay.remove()
    trigger.setAttribute('aria-expanded', 'false')
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true })
  }
  function dismiss(event) {
    event.preventDefault()
    event.stopImmediatePropagation()
    close(true)
    done(ctx)
  }
  ui.on(window, 'keydown', (event) => {
    if (!active || !['Escape', 'Tab'].includes(event.key)) return
    if (event.key === 'Escape') dismiss(event)
    else {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }, { capture: true })
  ui.on(dialog, 'cancel', (event) => { if (active) dismiss(event) }, { capture: true })
  ui.on(document, 'visibilitychange', () => { if (active) lock(active) })
  ui.on(trigger, 'click', () => {
    if (active) return
    const overlay = document.createElement('button')
    overlay.type = 'button'
    overlay.className = `sn-ambient-overlay sn-${kind}${ctx.reducedMotion ? ' is-steady' : ''}`
    overlay.setAttribute('aria-label', stop)
    overlay.innerHTML = `<span class="sn-ambient-hint"><strong>Turn your brightness up.</strong><span>Tap anywhere to ${kind === 'lamp' ? 'put the lamp out' : 'turn the glow off'}.</span></span>`
    const overlayEvents = new AbortController()
    const state = { overlay, events: overlayEvents }
    active = state
    if (overlay.showPopover) overlay.setAttribute('popover', 'manual')
    dialog.append(overlay)
    if (overlay.showPopover) {
      try { overlay.showPopover() } catch { overlay.removeAttribute('popover') }
    }
    trigger.setAttribute('aria-expanded', 'true')
    overlay.focus({ preventScroll: true })
    for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) {
      overlay.addEventListener(type, (event) => event.stopPropagation(), { signal: overlayEvents.signal })
    }
    overlay.addEventListener('click', dismiss, { signal: overlayEvents.signal })
    if (kind === 'lamp' && !ctx.reducedMotion) {
      const startAt = performance.now()
      state.timer = setInterval(() => {
        const t = (performance.now() - startAt) / 1000
        const noise = Math.sin(t * 2.8) * .63 + Math.sin(t * 6.4 + 2.1) * .25 + Math.sin(t * 10.1) * .12
        overlay.style.setProperty('--sn-flame-scale', 1 + .045 * noise)
        overlay.style.setProperty('--sn-flame-light', 1 + .075 * noise)
      }, 125)
    }
    lock(state)
  })
  return { destroy() { close(false); ui.destroy() } }
}

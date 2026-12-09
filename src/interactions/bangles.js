import { done, drag, readCount, setup, status } from './shared.js'

const key = 'sn_bangles'
const colors = (index) => index % 2 ? 'ivory' : 'red'

export function mount(el, ctx) {
  const rings = Array.from({ length: 8 }, (_, i) =>
    `<span class="sn-bangle sn-drag-handle ${colors(i)}" aria-hidden="true"></span>`).join('')
  const ui = setup(el, 'bangles', `<div class="sn-bangle-tray">${rings}</div>
    <div class="sn-bangle-wrist" aria-hidden="true">
      <svg viewBox="0 0 124 90"><path d="M29 90 38 20Q55-2 86 15l11 75Z" fill="#ca8c64"/>
        <path d="M38 20q26 10 48-5" fill="none" stroke="#a2674a" stroke-width="2"/></svg>
      <div class="sn-bangle-stack"></div>
    </div>
    <p>Drag bangles from the tray onto the wrist.</p>
    <p class="sn-counter" aria-live="polite"></p>
    <div class="sn-controls"><button type="button" class="sn-btn" data-add>Add a bangle</button>
    <button type="button" class="sn-btn" data-sound aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Zm13 0q4 3 0 6m3-9q7 6 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg> Bangle sound
    </button></div>${status}`)
  const tray = [...ui.root.querySelectorAll('.sn-bangle-tray .sn-bangle')]
  const wrist = ui.pick('.sn-bangle-wrist')
  const stack = ui.pick('.sn-bangle-stack')
  const addButton = ui.pick('[data-add]')
  const sound = ui.pick('[data-sound]')
  const animations = new Set()
  let count = readCount(ctx, key, 8)
  let audio
  let audible = false
  const Audio = window.AudioContext || window.webkitAudioContext
  sound.hidden = !Audio

  function clink() {
    if (!audible || audio?.state !== 'running') return
    const now = audio.currentTime
    const note = audio.createOscillator()
    const volume = audio.createGain()
    note.type = 'sine'
    note.frequency.setValueAtTime(1580, now)
    note.frequency.exponentialRampToValueAtTime(1120, now + .11)
    volume.gain.setValueAtTime(.065, now)
    volume.gain.exponentialRampToValueAtTime(.001, now + .13)
    note.connect(volume)
    volume.connect(audio.destination)
    note.onended = () => { note.disconnect(); volume.disconnect() }
    note.start(now)
    note.stop(now + .14)
  }
  function showRing(index, animate) {
    const ring = document.createElement('span')
    ring.className = `sn-bangle ${colors(index)}`
    ring.style.setProperty('--sn-ring-offset', `${index * 5}px`)
    stack.append(ring)
    if (animate && !ctx.reducedMotion && ring.animate) {
      const animation = ring.animate([
        { transform: 'rotateX(70deg) rotate(18deg) translateX(6px)' },
        { transform: 'rotateX(70deg) rotate(-8deg) translateX(-3px)' },
        { transform: 'rotateX(70deg)' },
      ], { duration: 300, easing: 'ease-out' })
      animations.add(animation)
      animation.onfinish = () => animations.delete(animation)
    }
  }
  function render() {
    tray.forEach((ring, i) => {
      ring.classList.toggle('is-used', i < count)
      ring.classList.toggle('is-next', i === count)
    })
    ui.pick('.sn-counter').textContent = `${count} of 8 bangles`
    addButton.textContent = count === 8 ? 'Start again' : 'Add a bangle'
    ui.pick('[role=status]').textContent = count === 8 ? 'Sam’s siblings slip them on her wrists.' : ''
  }
  function add() {
    if (count === 8) return
    showRing(count++, true)
    ctx.store.set(key, count)
    clink()
    render()
    if (count === 8) done(ctx)
  }
  for (const [index, ring] of tray.entries()) {
    let start
    drag(ui.on, ring, {
      move(event) {
        if (index !== count) return
        start ??= { x: event.clientX, y: event.clientY }
        ring.style.translate = `${event.clientX - start.x}px ${event.clientY - start.y}px`
        ring.classList.add('is-dragging')
      },
      drop(event) {
        if (!start || index !== count) return
        const { left, right, top, bottom } = wrist.getBoundingClientRect()
        if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) add()
      },
      reset() {
        start = null
        ring.style.translate = ''
        ring.classList.remove('is-dragging')
      },
    })
  }
  ui.on(addButton, 'click', () => {
    if (count < 8) add()
    else {
      count = 0
      ctx.store.set(key, count)
      stack.replaceChildren()
      render()
    }
  })
  ui.on(sound, 'click', () => {
    try {
      audio ??= new Audio()
      audible = !audible
      sound.setAttribute('aria-pressed', audible)
      if (audible) audio.resume().catch(() => {})
    } catch { sound.hidden = true }
  })
  for (let i = 0; i < count; i++) showRing(i, false)
  render()
  return {
    destroy() {
      for (const animation of animations) animation.cancel()
      audio?.close().catch(() => {})
      ui.destroy()
    },
  }
}

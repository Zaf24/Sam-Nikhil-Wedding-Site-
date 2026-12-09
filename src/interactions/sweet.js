import { burst, done, drag, setup, status, svgPoint } from './shared.js'

const mouths = [{ x: 87, y: 80 }, { x: 213, y: 80 }]
const sweets = '<circle r="13" fill="#e69a23" stroke="#9e591c" stroke-width="2"/><path d="M-6-4h.1m9-3h.1M6 4h.1m-12 3h.1" stroke="#ffdc72" stroke-width="3" stroke-linecap="round"/>'

function portrait(x, name, hair, outfit, sam) {
  return `<g transform="translate(${x} 0)">
    <path d="M-46 137q5-40 46-40t46 40" fill="${outfit}"/>
    ${sam ? '<path d="M-28 68q-16 30 1 43-6-12 27-16 33 4 27 16 17-13 1-43Z" fill="#392023"/>' : ''}
    <path d="M-9 85h18v18q-9 8-18 0Z" fill="${hair}"/>
    <ellipse cy="65" rx="26" ry="33" fill="${hair}"/>
    <path d="M-26 68q-11-40 25-41 35-1 27 39-2-22-17-24-9 11-27 13-6 7-8 13Z" fill="#392023"/>
    <path d="M-12 64h.1m24 0h.1" stroke="#392023" stroke-width="4" stroke-linecap="round"/>
    ${sam ? '<path d="M0 56h.1" stroke="#a63352" stroke-width="3" stroke-linecap="round"/><circle cx="-24" cy="80" r="4" fill="#eabc4f"/><circle cx="24" cy="80" r="4" fill="#eabc4f"/>' : '<path d="M-19 79q4 17 19 18 15-1 19-18-8 12-19 11-11 1-19-11" fill="#392023"/>'}
    <path class="sn-sweet-smile" d="M-6 80q6 6 12 0" fill="none" stroke="#652d28" stroke-width="2" stroke-linecap="round"/>
    <ellipse class="sn-sweet-mouth" cy="80" rx="7" ry="5" fill="#652d28"/>
    <text y="129" text-anchor="middle" fill="#fff8ec">${name}</text>
  </g>`
}

export function mount(el, ctx) {
  const ui = setup(el, 'sweet', `<svg class="sn-illustration" viewBox="0 0 300 192" aria-hidden="true">
    ${portrait(87, 'Sam', '#c9865f', '#a93959', true)}${portrait(213, 'Nikhil', '#a7694d', '#655239', false)}
    <ellipse cx="150" cy="169" rx="35" ry="9" fill="#e9b75e" opacity=".55"/>
    <g class="sn-drag-handle" data-sweet transform="translate(150 158)">
      <circle r="23" fill="transparent"/>${sweets}
    </g></svg>
    <p>Drag a laddoo from the plate to Sam or Nikhil.</p>
    <button type="button" class="sn-btn">Feed a sweet</button>${status}`)
  const svg = ui.pick('svg')
  const sweet = ui.pick('[data-sweet]')
  const button = ui.pick('button')
  const message = ui.pick('[role=status]')
  const faces = [...svg.querySelectorAll('.sn-sweet-mouth')].map((mouth) => mouth.parentElement)
  let animation
  let next = 0

  function near(point, radius) {
    return mouths.findIndex(({ x, y }) => Math.hypot(point.x - x, point.y - y) <= radius)
  }
  function open(index) {
    faces.forEach((face, i) => face.classList.toggle('is-open', i === index))
  }
  function reset() {
    sweet.setAttribute('transform', 'translate(150 158)')
    open(-1)
  }
  function feed(index) {
    message.textContent = 'Wishing you a sweet life ahead'
    burst(ctx, faces[index].querySelector('.sn-sweet-mouth'), ['sparkle'], 22, 750)
    next = 1 - index
    done(ctx)
  }
  drag(ui.on, sweet, {
    move(event) {
      if (animation) return
      const { x, y } = svgPoint(svg, event)
      sweet.setAttribute('transform', `translate(${x} ${y})`)
      open(near({ x, y }, 34))
    },
    drop(event) {
      if (animation) return
      const index = near(svgPoint(svg, event), 23)
      if (index >= 0) feed(index)
    },
    reset() { if (!animation) reset() },
  })
  ui.on(button, 'click', () => {
    if (animation) return
    const index = next
    if (ctx.reducedMotion || !sweet.animate) {
      feed(index)
      reset()
      return
    }
    const { x, y } = mouths[index]
    open(index)
    animation = sweet.animate([
      { transform: 'translate(150px, 158px)' },
      { transform: `translate(${(150 + x) / 2}px, 119px)` },
      { transform: `translate(${x}px, ${y}px)` },
    ], { duration: 360, easing: 'ease-out' })
    animation.onfinish = () => {
      animation = null
      reset()
      feed(index)
    }
  })
  return { destroy() { animation?.cancel(); ui.destroy() } }
}

import { done, setup, status } from './shared.js'

const dancers = ['#c95877', '#d2a854', '#a86091', '#db8561', '#8662a3'].map((color, i) => `
  <g transform="translate(${81 + i * 36} ${i % 2 ? 61 : 69})">
    <path d="M-5 17l-7 12m16-13 12 10" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-5 1l-9-5-7 4m26 0 11-9 8 4" stroke="${color}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M-7 0H7l3 18h-20Z" fill="${color}"/><circle cy="-10" r="6" fill="#c38561"/>
  </g>`).join('')

export function mount(el, ctx) {
  const ui = setup(el, 'train', `<svg class="sn-illustration" viewBox="0 0 300 110" aria-hidden="true">
    <path d="M16 88C95 122 210 42 284 76" fill="none" stroke="currentColor" stroke-width="2" opacity=".3" stroke-dasharray="2 7"/>
    <g class="sn-train-dancers">${dancers}</g></svg>
    <button class="sn-btn" type="button">Join the dance train</button>${status}`)
  const line = ui.pick('.sn-train-dancers')
  const move = () => {
    if (ctx.reducedMotion) return
    line.classList.remove('is-moving')
    line.getBoundingClientRect()
    line.classList.add('is-moving')
  }
  move()
  ui.on(ui.pick('button'), 'click', () => {
    move()
    ui.pick('[role=status]').textContent = 'All aboard! The dance floor is open.'
    done(ctx)
  })
  return { destroy: ui.destroy }
}

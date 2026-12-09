import { done, setup, status } from './shared.js'

const key = 'sn_prasad'
const hand = `<path d="M37 114 23 84C18 74 9 61 12 55c3-7 11 2 17 10l-8-28c-1-8 7-10 10-2l9 23-5-35c0-7 8-8 10-1l6 33 1-27c0-8 9-7 10 0l1 29 6-14c4-7 11-2 8 5-7 18-3 28 8 33l12 6-5 24-55 3Z"
  fill="#d39872" stroke="#925937" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M38 81q8-11 21-12m-5 26q11 0 16 6" fill="none" stroke="#aa704b" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M35 111q28 8 59-4l-2 13H40Z" fill="#807e9d"/>`

export function mount(el, ctx) {
  const ui = setup(el, 'hands', `<svg class="sn-illustration" viewBox="0 0 280 150" aria-hidden="true">
    <g class="sn-hand-left"><g transform="translate(21 9)">${hand}</g></g>
    <g class="sn-hand-right"><g transform="translate(259 9) scale(-1 1)">${hand}</g></g>
    <path class="sn-prasad" d="M116 95q-5-10 5-17 1-11 12-10 10-7 17 2 10 0 13 10 10 8 2 15-24 8-49 0Z" fill="#9d683f"/>
  </svg>
  <p>Hold out both hands, cupped together, to receive it.</p>
  <button class="sn-btn" type="button">Cup both hands</button>${status}`)
  const button = ui.pick('button')
  let cupped = ctx.store.get(key, false) === true
  if (ctx.reducedMotion) ui.root.classList.add('is-steady')
  function render() {
    ui.root.classList.toggle('is-cupped', cupped || ctx.reducedMotion)
    if (cupped) button.setAttribute('aria-disabled', 'true')
    ui.pick('[role=status]').textContent = cupped ? 'Ready to receive Karah Prasad.' : ''
  }
  ui.on(button, 'click', () => {
    if (cupped) return
    cupped = true
    ctx.store.set(key, true)
    render()
    done(ctx)
  })
  render()
  return { destroy: ui.destroy }
}

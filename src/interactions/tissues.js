import { done, readCount, setup } from './shared.js'

const key = 'sn_tissues'
const tissue = 'M97 86q3-24 23-38 17 10 34-1l13 39m-47-38q6 18 2 32'

export function mount(el, ctx) {
  const ui = setup(el, 'tissues', `<svg class="sn-illustration" viewBox="0 0 260 155" aria-hidden="true">
    <path d="m60 93 29-20h94l17 20v40l-27 13H60Z" fill="#797996"/>
    <path d="m60 93 29-20h94l17 20-26 13H60Z" fill="#a5a4ba"/>
    <ellipse cx="132" cy="86" rx="43" ry="5" fill="#5b5877"/>
    <path d="${tissue}" fill="#fdf2e8" stroke="#cac0c9" stroke-width="2"/>
    <path class="sn-floating-tissue" d="${tissue}" fill="#fff9f0" stroke="#cac0c9" stroke-width="2" opacity="0"/>
    <path d="M66 110h104v30H66Z" fill="#9291ae"/><path d="M76 121q26-10 48 2t39-2m-87 9q26-10 48 2t39-2" fill="none" stroke="#c7c4d5" stroke-width="1.5"/>
  </svg>
  <button class="sn-btn" type="button">Pass a tissue</button>
  <p class="sn-counter" role="status"></p>`)
  let count = readCount(ctx, key)
  let animation
  function render() {
    ui.pick('[role=status]').textContent = `You’ve passed ${count} ${count === 1 ? 'tissue' : 'tissues'}`
  }
  ui.on(ui.pick('button'), 'click', () => {
    count = Math.min(count + 1, Number.MAX_SAFE_INTEGER)
    ctx.store.set(key, count)
    render()
    if (!ctx.reducedMotion) {
      animation?.cancel()
      animation = ui.pick('.sn-floating-tissue').animate?.([
        { opacity: 1, transform: 'translate(0, 0)' },
        { opacity: .8, transform: 'translate(10px, -24px)' },
        { opacity: 0, transform: 'translate(24px, -43px)' },
      ], { duration: 540, easing: 'ease-out' })
    }
    done(ctx)
  })
  render()
  return { destroy() { animation?.cancel(); ui.destroy() } }
}

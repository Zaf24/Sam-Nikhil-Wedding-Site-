import { burst, done, flowers, readCount, setup, status } from './shared.js'

const key = 'sn_stool'

export function mount(el, ctx) {
  const ui = setup(el, 'stool', `<svg class="sn-illustration" viewBox="0 0 300 145" aria-hidden="true">
    <path d="M37 127h218" stroke="currentColor" opacity=".22" stroke-width="2" stroke-linecap="round"/>
    <path d="M167 83h64m-55 0-5 43m51-43 5 43m-54-16h52" stroke="#996130" stroke-width="6" stroke-linecap="round"/>
    <path d="M165 81h68" stroke="#d09c55" stroke-width="8" stroke-linecap="round"/>
    <g class="sn-stool-figure">
      <path d="M-8 94l-5 28h-9m29-28 5 28h9" fill="none" stroke="#663548" stroke-width="6" stroke-linecap="round"/>
      <path d="M-12 60Q0 54 12 60l9 36q-21 7-42 0Z" fill="#ad4966"/>
      <path d="M-11 60l29 35m-30-31-16 20m40-20 17 20" fill="none" stroke="#ecad56" stroke-width="4" stroke-linecap="round"/>
      <circle cy="43" r="13" fill="#c9865f"/><path d="M-13 47q-5-21 12-20 17-1 14 19-4-10-10-11-9 7-16 12Z" fill="#392023"/>
    </g></svg>
    <div class="sn-stool-flowers" hidden>${flowers}</div>
    <p class="sn-counter" aria-live="polite"></p>
    <button type="button" class="sn-btn">Step up</button>${status}`)
  const figure = ui.pick('.sn-stool-figure')
  const button = ui.pick('button')
  if (ctx.reducedMotion) ui.pick('.sn-illustration').setAttribute('hidden', '')
  let count = readCount(ctx, key, 7)
  let animation
  function render() {
    figure.setAttribute('transform', `translate(${count % 2 ? '199 -44' : '101 0'})`)
    ui.pick('.sn-counter').textContent = `${count} of 7`
    button.textContent = count === 7 ? 'Start again' : count % 2 ? 'Step down' : 'Step up'
    ui.pick('.sn-stool-flowers').hidden = count !== 7
    ui.pick('[role=status]').textContent = count === 7
      ? 'Then: a shower of marigold and rose petals, and the dance floor opens.' : ''
  }
  ui.on(button, 'click', () => {
    const previous = count
    count = count === 7 ? 0 : count + 1
    ctx.store.set(key, count)
    render()
    animation?.cancel()
    if (!ctx.reducedMotion && count > 0) {
      const up = count % 2
      animation = figure.animate?.([
        { transform: `translate(${up ? '101px, 0px' : '199px, -44px'})` },
        { transform: `translate(${up ? '199px, -52px' : '101px, -6px'})`, offset: .78 },
        { transform: `translate(${up ? '199px, -44px' : '101px, 0px'})` },
      ], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' })
    }
    if (previous !== 7 && count === 7) {
      burst(ctx, ui.root, ['marigold', 'rose'], 64, 1350)
      done(ctx)
    }
  })
  render()
  return { destroy() { animation?.cancel(); ui.destroy() } }
}

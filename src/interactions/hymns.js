import { done, readCount, setup, status } from './shared.js'

const key = 'sn_laavan'

export function mount(el, ctx) {
  const ui = setup(el, 'hymns', `<div class="sn-hymns-canopy" aria-hidden="true"></div>
    <ol class="sn-hymn-dots" aria-label="Four Laavan rounds">${[1, 2, 3, 4].map((n) => `<li>${n}</li>`).join('')}</ol>
    <p class="sn-counter" aria-live="polite"></p>
    <button class="sn-btn" type="button">Next round</button>${status}`)
  if (ctx.reducedMotion) ui.root.classList.add('is-steady')
  const dots = [...ui.root.querySelectorAll('li')]
  const button = ui.pick('button')
  let count = readCount(ctx, key, 4)
  function render() {
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-filled', i < count)
      if (i + 1 === count) dot.setAttribute('aria-current', 'step')
      else dot.removeAttribute('aria-current')
    })
    ui.pick('.sn-counter').textContent = `${count} of 4 rounds`
    ui.pick('[role=status]').textContent = count === 4 ? 'After the fourth round, we’re married!' : ''
    button.textContent = count === 4 ? 'Start again' : 'Next round'
  }
  ui.on(button, 'click', () => {
    count = count === 4 ? 0 : count + 1
    ctx.store.set(key, count)
    render()
    if (count === 4) done(ctx)
  })
  render()
  return { destroy: ui.destroy }
}

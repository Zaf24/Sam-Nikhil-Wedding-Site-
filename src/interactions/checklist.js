import { done, setup, status } from './shared.js'

const key = 'sn_gurdwara'
const items = [
  ['head', 'Head covered', 'A scarf, dupatta or large handkerchief; caps don’t count.'],
  ['shoes', 'Shoes off at the door'],
  ['clothes', 'Shoulders and knees covered'],
  ['floor', 'Ready to sit on the floor'],
  ['substances', 'No alcohol or tobacco'],
  ['phone', 'Phone on silent'],
]

export function mount(el, ctx) {
  const ui = setup(el, 'checklist', `<div class="sn-checklist-items" role="group" aria-label="Gurdwara checklist">
    ${items.map(([id, label, detail]) => `<label class="sn-check-item">
      <input type="checkbox" name="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="5"/><path d="m5 12 4 4 10-9" pathLength="1"/>
      </svg><span>${label}${detail ? `<small>${detail}</small>` : ''}</span>
    </label>`).join('')}</div>${status}`)
  if (ctx.reducedMotion) ui.root.classList.add('is-steady')
  const controls = [...ui.root.querySelectorAll('input')]
  const saved = ctx.store.get(key, {})
  function render() {
    const complete = controls.every((box) => box.checked)
    ui.root.classList.toggle('is-ready', complete)
    ui.pick('[role=status]').textContent = complete ? 'You’re all set' : ''
    return complete
  }
  for (const box of controls) {
    box.checked = saved?.[box.name] === true
    ui.on(box, 'change', () => {
      ctx.store.set(key, Object.fromEntries(controls.map((input) => [input.name, input.checked])))
      if (render()) done(ctx)
    })
  }
  render()
  return { destroy: ui.destroy }
}

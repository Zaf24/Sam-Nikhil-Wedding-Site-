import { done, setup } from './shared.js'

const elements = [
  ['Earth', '#a88c58', 'M-12 8 0-9 12 8Zm6-9 6 4 5-4'],
  ['Water', '#478597', 'M0-12C0-8-9-3-9 3a9 9 0 1 0 18 0C9-3 0-8 0-12Z'],
  ['Fire', '#c16b40', 'M1-12C4-2 12-1 10 6 8 14-9 13-9 4c0-6 6-7 6-13 3 2 3 5 3 7 3-3 2-6 1-10Z'],
  ['Air', '#758955', 'M-13-4H5c8 0 7-10 0-8m-18 13H9c6 0 5 10-1 8m-18-3H0'],
  ['Space', '#806091', 'M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3Zm-11-9h.1m21 19h.1'],
]

export const vows = 'Rounds 7 to 9: after Sam’s dad places her hand in Nikhil’s, we make our vows before the five elements.'

function point(angle, r) {
  return [100 + Math.sin(angle) * r, 100 - Math.cos(angle) * r].join(' ')
}

function wheel() {
  return elements.map(([, color, icon], i) => {
    const gap = .035
    const angle = i * Math.PI * 2 / elements.length
    const start = angle - Math.PI / elements.length + gap
    const end = angle + Math.PI / elements.length - gap
    const arc = `M${point(start, 94)} A94 94 0 0 1 ${point(end, 94)} L${point(end, 32)} A32 32 0 0 0 ${point(start, 32)}Z`
    return `<g data-element="${i}" style="--sn-element: ${color}">
      <path class="sn-element-segment" d="${arc}"/>
      <path class="sn-element-icon" d="${icon}" transform="translate(${point(angle, 65)})"/></g>`
  }).join('')
}

export function mount(el, ctx, { embedded = false } = {}) {
  const ui = setup(el, 'elements', `<svg class="sn-illustration sn-elements-wheel" viewBox="0 0 200 200" aria-hidden="true">
    ${wheel()}<circle cx="100" cy="100" r="26" fill="none" stroke="currentColor" opacity=".34"/>
    <path d="M100 88v24m-12-12h24m-18-6 12 12m0-12-12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>
    <div class="sn-controls" role="group" aria-label="Five elements">${elements.map(([name], i) =>
    `<button type="button" class="sn-btn" data-pick="${i}" aria-pressed="false">${name}</button>`).join('')}</div>
    ${embedded ? '' : `<p>${vows}</p>`}`)
  const segments = [...ui.root.querySelectorAll('[data-element]')]
  const buttons = [...ui.root.querySelectorAll('[data-pick]')]
  let selected = -1
  let timer
  function show(index, manual) {
    selected = index
    segments.forEach((segment, i) => segment.classList.toggle('is-lit', i === index))
    if (manual) {
      clearInterval(timer)
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
      if (!embedded) done(ctx)
    }
  }
  if (!ctx.reducedMotion) {
    show(0, false)
    timer = setInterval(() => {
      show(selected + 1, false)
      if (selected === elements.length - 1) clearInterval(timer)
    }, 1200)
  } else {
    segments.forEach((segment) => segment.classList.add('is-lit'))
  }
  segments.forEach((segment, i) => ui.on(segment, 'click', () => show(i, true)))
  buttons.forEach((button, i) => ui.on(button, 'click', () => show(i, true)))
  return { destroy() { clearInterval(timer); ui.destroy() } }
}

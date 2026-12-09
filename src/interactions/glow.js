import { mountAmbient } from './ambient.js'

export function mount(el, ctx) {
  return mountAmbient(el, ctx, 'glow')
}

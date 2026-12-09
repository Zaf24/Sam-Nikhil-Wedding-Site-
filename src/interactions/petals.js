import { burst, done, flowers, setup } from './shared.js'

export function mount(el, ctx) {
  const ui = setup(el, 'petals', `${flowers}<button type="button" class="sn-btn">Shower petals</button>`)
  const shower = () => burst(ctx, ui.pick('svg'), ['marigold', 'rose'], 75, 1450)
  const frame = ctx.reducedMotion ? null : requestAnimationFrame(shower)
  ui.on(ui.pick('button'), 'click', () => {
    shower()
    done(ctx)
  })
  return { destroy() { if (frame !== null) cancelAnimationFrame(frame); ui.destroy() } }
}

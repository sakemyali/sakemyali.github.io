import { HOLD_MS, SKIP_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'

function chargeAt(engine, now) {
  return engine.press ? Math.min(1, (now - engine.press.at) / HOLD_MS) : 0
}

export function holdPress(engine, now, dt) {
  const { grid, press, variant } = engine
  const amount = chargeAt(engine, now)
  if (variant.hold) variant.hold(grid, press.x, press.y, amount, dt)
  else grid.charge = { x: press.x, y: press.y, amount }
}

export function beginPress(engine, event) {
  if (event.button !== 0) return false
  if (event.target instanceof Element && event.target.closest(SKIP_SELECTOR)) return false
  if (engine.page && engine.grid.reduced) return false
  engine.press = { x: event.clientX, y: event.clientY + scrollTop(engine), at: performance.now() }
  return true
}

export function releasePress(engine) {
  const { grid, variant } = engine
  const power = 0.3 + 0.7 * chargeAt(engine, performance.now())
  const { x, y } = engine.press
  engine.press = null
  grid.charge = null
  if (grid.reduced) variant.still(grid, x, y, power)
  else variant.fire(grid, x, y, power)
}

export function switchVariant(engine, next) {
  const { grid, press, variant } = engine
  if (press && variant.hold) variant.fire(grid, press.x, press.y, 0.3)
  engine.press = null
  grid.charge = null
  engine.variant = next
}

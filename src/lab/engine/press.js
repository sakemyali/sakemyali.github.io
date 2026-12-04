import { chargeHeat } from '../zones/charge.js'
import { profileForZone } from '../zones.js'
import { HOLD_MS, SKIP_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'
import { isSkipArea } from './skip.js'
import { zoneAt } from './zone.js'

export function chargeAt(engine, now) {
  return engine.press ? Math.min(1, (now - engine.press.at) / HOLD_MS) : 0
}

function profileFor(engine, zone) {
  return engine.page ? profileForZone(zone) : engine.variant
}

export function explodeAt(engine, point, zone, charge) {
  engine.grid.shake = 4 + 16 * charge
  profileFor(engine, zone).fire(engine.grid, point.x, point.y, charge)
}

function firePress(engine, charge) {
  explodeAt(engine, engine.press, engine.press.zone, charge)
}

export function holdPress(engine, now, dt) {
  const { grid, press } = engine
  chargeHeat(grid, press.x, press.y, chargeAt(engine, now), dt)
}

export function beginPress(engine, event) {
  if (event.button !== 0 || engine.grid.reduced) return false
  if (isSkipArea(event.target, SKIP_SELECTOR)) return false
  engine.press = { x: event.clientX, y: event.clientY + scrollTop(engine), at: performance.now(), zone: zoneAt(event.target, event.clientY) }
  return true
}

export function releasePress(engine) {
  firePress(engine, chargeAt(engine, performance.now()))
  engine.press = null
}

export function switchVariant(engine, next) {
  if (engine.press) firePress(engine, 0)
  engine.press = null
  engine.variant = next
}

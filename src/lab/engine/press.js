import { chargeHeat } from '../zones/charge.js'
import { profileForZone } from '../zones.js'
import { HOLD_MS, SKIP_SELECTOR, ZONE_ATTRIBUTE, ZONE_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'

function chargeAt(engine, now) {
  return engine.press ? Math.min(1, (now - engine.press.at) / HOLD_MS) : 0
}

function zoneOf(target) {
  if (!(target instanceof Element)) return null
  const zone = target.closest(ZONE_SELECTOR)
  return zone ? zone.getAttribute(ZONE_ATTRIBUTE) : null
}

function profileFor(engine) {
  return engine.page ? profileForZone(engine.press.zone) : engine.variant
}

function firePress(engine, charge) {
  const { grid, press } = engine
  grid.shake = 4 + 16 * charge
  profileFor(engine).fire(grid, press.x, press.y, charge)
}

export function holdPress(engine, now, dt) {
  const { grid, press } = engine
  chargeHeat(grid, press.x, press.y, chargeAt(engine, now), dt)
}

export function beginPress(engine, event) {
  if (event.button !== 0 || engine.grid.reduced) return false
  if (event.target instanceof Element && event.target.closest(SKIP_SELECTOR)) return false
  engine.press = { x: event.clientX, y: event.clientY + scrollTop(engine), at: performance.now(), zone: zoneOf(event.target) }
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

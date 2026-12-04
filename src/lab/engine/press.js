import { chargeHeat } from '../zones/charge.js'
import { profileForZone } from '../zones.js'
import { HOLD_MS, MODAL_SELECTOR, SKIP_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'
import { isSkipArea } from './skip.js'
import { isOnText, sameMark, selectionMark } from './text.js'
import { zoneAt } from './zone.js'

export function chargeAt(engine, now) {
  return engine.press ? Math.min(1, (now - engine.press.at) / HOLD_MS) : 0
}

export function explodeAt(engine, point, zone, charge) {
  engine.grid.shake = 4 + 16 * charge
  profileForZone(zone).fire(engine.grid, point.x, point.y, charge)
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
  if (document.querySelector(MODAL_SELECTOR) || isSkipArea(event.target, SKIP_SELECTOR)) return false
  if (isOnText(event.clientX, event.clientY)) return false
  engine.press = {
    x: event.clientX,
    y: event.clientY + scrollTop(),
    at: performance.now(),
    zone: zoneAt(event.target, event.clientY),
    selection: selectionMark(),
  }
  return true
}

export function cancelPress(engine) {
  if (!engine.press) return false
  engine.press = null
  return true
}

export function selectionAppeared(press) {
  const mark = selectionMark()
  return Boolean(mark) && !sameMark(mark, press.selection)
}

export function cancelSelectingPress(engine) {
  return Boolean(engine.press) && selectionAppeared(engine.press) && cancelPress(engine)
}

export function releasePress(engine, fire = true) {
  if (fire && !document.querySelector(MODAL_SELECTOR) && !selectionAppeared(engine.press)) firePress(engine, chargeAt(engine, performance.now()))
  engine.press = null
}

import { chargeHeat } from '../zones/charge.js'
import { fireRing } from '../zones/front.js'
import { HOLD_MS, MODAL_SELECTOR, SKIP_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'
import { isSkipArea } from './skip.js'
import { isOnText, sameMark, selectionMark } from './text.js'

export function chargeAt(engine, now) {
  return engine.press ? Math.min(1, (now - engine.press.at) / HOLD_MS) : 0
}

export function explodeAt(engine, point, charge) {
  engine.grid.shake = 1 + 19 * charge
  fireRing(engine.grid, point, charge)
}

function firePress(engine, charge) {
  explodeAt(engine, engine.press, charge)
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

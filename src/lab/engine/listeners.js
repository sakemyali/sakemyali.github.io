import { IDLE_MS } from '../idle/schedule.js'
import { BRUSH_SKIP_SELECTOR, DESTROYED, MODAL_SELECTOR, WAIT_ATTRIBUTE } from './constants.js'
import { handleVisibility, wake } from './loop.js'
import { beginPress, cancelSelectingPress, markDoublePress, releasePress, trackPressMove } from './press.js'
import { measure, watchWaits } from './regions.js'
import { unwatchReducedMotion, watchReducedMotion } from './reducedMotion.js'
import { isSkipArea } from './skip.js'
import { TRAIL_ATTRIBUTE, isTrailOff } from './trail.js'
import { resize } from './viewport.js'

function isAlive(engine) {
  return engine.raf !== DESTROYED
}

function refreshSkip(engine) {
  const { pointer } = engine
  if (!pointer.inside) return
  pointer.skipped = isSkipArea(document.elementFromPoint(pointer.x, pointer.y), BRUSH_SKIP_SELECTOR)
}

function markActive(engine) {
  engine.pointer.activeAt = performance.now()
  clearTimeout(engine.idleTimer)
  engine.idleTimer = setTimeout(() => isAlive(engine) && wake(engine), IDLE_MS + 20)
}

function handleScroll(engine) {
  markActive(engine)
  refreshSkip(engine)
  engine.dirty = true
  wake(engine)
}

function handlePointerMove(engine, event) {
  if (event.pointerType === 'touch') return
  engine.pointer.x = event.clientX
  engine.pointer.y = event.clientY
  engine.pointer.inside = true
  engine.pointer.skipped = isSkipArea(event.target, BRUSH_SKIP_SELECTOR)
  trackPressMove(engine, event.clientX, event.clientY)
  markActive(engine)
  wake(engine)
}

function handleResize(engine) {
  markActive(engine)
  resize(engine)
}

function settleUnderModal(engine) {
  if (document.querySelector(MODAL_SELECTOR) || isTrailOff()) engine.press = null
  refreshSkip(engine)
  wake(engine)
}

function handleAttributes(engine) {
  if (!isAlive(engine)) return
  watchWaits(engine)
  settleUnderModal(engine)
}

function handleKeyDown(engine) {
  markActive(engine)
  wake(engine)
}

function handlePointerOut(engine, event) {
  if (event.relatedTarget) return
  engine.pointer.inside = false
  wake(engine)
}

function handlePointerDown(engine, event) {
  engine.pointer.held = true
  if (beginPress(engine, event)) wake(engine)
}

function handlePointerUp(engine, event, fire = true) {
  if (event.pointerType === 'touch') engine.pointer.inside = false
  engine.pointer.held = false
  markActive(engine)
  if (!engine.press) return
  releasePress(engine, fire)
  wake(engine)
}

function handleMouseDown(engine, event) {
  if (event.detail >= 2) markDoublePress(engine)
}

function handleSelectionChange(engine) {
  if (cancelSelectingPress(engine)) wake(engine)
}

function observeBody(engine) {
  if (typeof ResizeObserver === 'undefined') return null
  const observer = new ResizeObserver(() => isAlive(engine) && measure(engine))
  observer.observe(document.body)
  return observer
}

function observeAttributes(engine) {
  if (typeof MutationObserver === 'undefined') return null
  const observer = new MutationObserver(() => handleAttributes(engine))
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [WAIT_ATTRIBUTE, 'open', TRAIL_ATTRIBUTE], subtree: true })
  return observer
}

function windowListeners(engine) {
  return [
    ['resize', () => handleResize(engine)],
    ['scroll', () => handleScroll(engine), { passive: true }],
    ['pointermove', (event) => handlePointerMove(engine, event), { passive: true }],
    ['pointerdown', (event) => handlePointerDown(engine, event)],
    ['mousedown', (event) => handleMouseDown(engine, event)],
    ['pointerup', (event) => handlePointerUp(engine, event)],
    ['pointercancel', (event) => handlePointerUp(engine, event, false)],
    ['keydown', () => handleKeyDown(engine)],
  ]
}

function documentListeners(engine) {
  return [
    ['pointerout', (event) => handlePointerOut(engine, event)],
    ['visibilitychange', () => handleVisibility(engine)],
    ['selectionchange', () => handleSelectionChange(engine)],
  ]
}

function remeasureWhenFontsLoad(engine) {
  if (document.fonts) document.fonts.ready.then(() => isAlive(engine) && measure(engine))
}

export function connect(engine) {
  const connection = {
    observers: [observeBody(engine), observeAttributes(engine)].filter(Boolean),
    windowListeners: windowListeners(engine),
    documentListeners: documentListeners(engine),
    reducedMotion: watchReducedMotion(engine),
  }
  for (const [type, listener, options] of connection.windowListeners) window.addEventListener(type, listener, options)
  remeasureWhenFontsLoad(engine)
  for (const [type, listener, options] of connection.documentListeners) document.addEventListener(type, listener, options)
  return connection
}

export function disconnect(connection) {
  for (const observer of connection.observers) observer.disconnect()
  for (const [type, listener] of connection.windowListeners) window.removeEventListener(type, listener)
  for (const [type, listener] of connection.documentListeners) document.removeEventListener(type, listener)
  unwatchReducedMotion(connection.reducedMotion)
}

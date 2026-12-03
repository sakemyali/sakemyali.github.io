import { IDLE_MS } from '../idle/schedule.js'
import { BRUSH_SKIP_SELECTOR, DESTROYED, WAIT_ATTRIBUTE } from './constants.js'
import { handleVisibility, wake } from './loop.js'
import { beginPress, releasePress } from './press.js'
import { measure, watchWaits } from './regions.js'
import { resize } from './viewport.js'

function isAlive(engine) {
  return engine.raf !== DESTROYED
}

function isSkipped(target) {
  return target instanceof Element && Boolean(target.closest(BRUSH_SKIP_SELECTOR))
}

function refreshSkip(engine) {
  const { pointer } = engine
  if (!pointer.inside) return
  pointer.skipped = isSkipped(document.elementFromPoint(pointer.x, pointer.y))
}

function markActive(engine) {
  engine.pointer.activeAt = performance.now()
  clearTimeout(engine.idleTimer)
  engine.idleTimer = setTimeout(() => isAlive(engine) && wake(engine), IDLE_MS + 20)
}

function handleScroll(engine) {
  markActive(engine)
  refreshSkip(engine)
  if (!engine.page) {
    measure(engine)
    return
  }
  engine.dirty = true
  wake(engine)
}

function handlePointerMove(engine, event) {
  if (event.pointerType === 'touch') return
  engine.pointer.x = event.clientX
  engine.pointer.y = event.clientY
  engine.pointer.inside = true
  engine.pointer.skipped = isSkipped(event.target)
  markActive(engine)
  wake(engine)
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

function handlePointerUp(engine, event) {
  if (event.pointerType === 'touch') engine.pointer.inside = false
  engine.pointer.held = false
  markActive(engine)
  if (!engine.press) return
  releasePress(engine)
  wake(engine)
}

function observeBody(engine) {
  if (!engine.page || typeof ResizeObserver === 'undefined') return null
  const observer = new ResizeObserver(() => isAlive(engine) && measure(engine))
  observer.observe(document.body)
  return observer
}

function observeWaits(engine) {
  if (typeof MutationObserver === 'undefined') return null
  const observer = new MutationObserver(() => isAlive(engine) && watchWaits(engine))
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [WAIT_ATTRIBUTE], subtree: true })
  return observer
}

function windowListeners(engine) {
  const onPointerUp = (event) => handlePointerUp(engine, event)
  return [
    ['resize', () => resize(engine)],
    ['scroll', () => handleScroll(engine), { passive: true }],
    ['pointermove', (event) => handlePointerMove(engine, event), { passive: true }],
    ['pointerdown', (event) => handlePointerDown(engine, event)],
    ['pointerup', onPointerUp],
    ['pointercancel', onPointerUp],
    ['keydown', () => handleKeyDown(engine)],
  ]
}

function documentListeners(engine) {
  return [
    ['pointerout', (event) => handlePointerOut(engine, event)],
    ['visibilitychange', () => handleVisibility(engine)],
  ]
}

function remeasureWhenFontsLoad(engine) {
  if (document.fonts) document.fonts.ready.then(() => isAlive(engine) && measure(engine))
}

export function connect(engine) {
  const connection = {
    observers: [observeBody(engine), observeWaits(engine)].filter(Boolean),
    windowListeners: windowListeners(engine),
    documentListeners: documentListeners(engine),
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
}

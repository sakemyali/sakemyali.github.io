import { wake } from './loop.js'

const QUERY = '(prefers-reduced-motion: reduce)'

function stopMotion(engine) {
  engine.press = null
  engine.trail = null
  engine.grid.effects = []
  engine.grid.shake = 0
}

export function applyReducedMotion(engine, reduced) {
  if (engine.grid.reduced === reduced) return
  engine.grid.reduced = reduced
  if (reduced) stopMotion(engine)
  engine.instances = new WeakMap()
  engine.dirty = true
  wake(engine)
}

export function watchReducedMotion(engine) {
  if (typeof window === 'undefined' || !window.matchMedia) return null
  const query = window.matchMedia(QUERY)
  const listener = (event) => applyReducedMotion(engine, event.matches)
  query.addEventListener('change', listener)
  return { query, listener }
}

export function unwatchReducedMotion(watch) {
  if (watch) watch.query.removeEventListener('change', watch.listener)
}

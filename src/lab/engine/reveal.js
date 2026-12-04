import { SCATTER_MS, WAIT_SELECTOR } from './constants.js'

function revealProgress(held, reduced, now) {
  if (held.waiting || held.since === undefined) return -1
  if (held.since === null || reduced) return 2
  return (now - held.since) / SCATTER_MS
}

export function advanceReveal(held, seen, reduced, now) {
  if (held.since === undefined && seen && !held.waiting) held.since = now
  const shown = revealProgress(held, reduced, now)
  if (shown >= 1) held.since = null
  return shown
}

export function watchWait(engine, element) {
  if (!engine.waits.has(element)) engine.waits.set(element, { waiting: Boolean(element.closest(WAIT_SELECTOR)), since: undefined })
}

import { PAINTERS } from '../painters.js'
import { FIGURE_ATTRIBUTE, FIGURE_SELECTOR, PITCH, WAIT_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'
import { heroArea } from '../ambient/area.js'
import { wake } from './loop.js'
import { watchWait } from './reveal.js'

function figureFor(engine, element, top) {
  const name = element.getAttribute(FIGURE_ATTRIBUTE)
  const painter = PAINTERS[name]
  const rect = element.getBoundingClientRect()
  if (!painter) return null
  const firstCol = Math.max(0, Math.ceil(rect.left / PITCH))
  const firstRow = Math.ceil((rect.top + top) / PITCH)
  const cols = Math.min(engine.grid.cols, Math.floor(rect.right / PITCH)) - firstCol
  const rows = Math.floor((rect.bottom + top) / PITCH) - firstRow
  if (cols < 2 || rows < 2) return null
  watchWait(engine, element)
  return { element, name, painter, firstCol, firstRow, cols, rows }
}

function collectFigures(engine, top) {
  const figures = []
  for (const element of document.querySelectorAll(FIGURE_SELECTOR)) {
    const figure = figureFor(engine, element, top)
    if (figure) figures.push(figure)
  }
  return figures
}

function watchedAreas(engine) {
  return engine.heroArea ? [...engine.figures, engine.heroArea] : engine.figures
}

export function watchWaits(engine) {
  let woke = false
  for (const { element } of watchedAreas(engine)) {
    const held = engine.waits.get(element)
    const waiting = !!element.closest(WAIT_SELECTOR)
    if (held.waiting && !waiting) held.since = performance.now()
    if (held.waiting !== waiting) woke = true
    held.waiting = waiting
  }
  if (!woke) return
  engine.dirty = true
  wake(engine)
}

export function measure(engine) {
  const top = scrollTop(engine)
  engine.figures = collectFigures(engine, top)
  engine.heroArea = heroArea(engine, top)
  watchWaits(engine)
  engine.figureTone.fill(0)
  engine.ambient.fill(0)
  engine.dirty = true
  wake(engine)
}

import { PAINTERS } from '../painters.js'
import { FIGURE_ATTRIBUTE, FIGURE_SELECTOR, PITCH, WAIT_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'
import { wake } from './loop.js'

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
  if (!engine.waits.has(element)) engine.waits.set(element, { waiting: !!element.closest(WAIT_SELECTOR), since: undefined })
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

function heroBottom(figures) {
  const hero = figures.find((figure) => figure.name === 'hero')
  return hero ? (hero.firstRow + hero.rows) * PITCH : Infinity
}

export function watchWaits(engine) {
  let woke = false
  for (const figure of engine.figures) {
    const held = engine.waits.get(figure.element)
    const waiting = !!figure.element.closest(WAIT_SELECTOR)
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
  engine.heroBottom = heroBottom(engine.figures)
  watchWaits(engine)
  engine.figureTone.fill(0)
  engine.dirty = true
  wake(engine)
}

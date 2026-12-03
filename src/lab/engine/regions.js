import { PAINTERS } from '../painters.js'
import { CLEAR_SELECTOR, FIGURE_ATTRIBUTE, FIGURE_SELECTOR, PITCH, REGION_PAD, TEXT_SELECTOR, WAIT_SELECTOR } from './constants.js'
import { markClearance, scrollTop } from './grid.js'
import { wake } from './loop.js'

function paddedBox(rect, top) {
  return { left: rect.left - REGION_PAD, right: rect.right + REGION_PAD, top: rect.top + top - REGION_PAD, bottom: rect.bottom + top + REGION_PAD }
}

function hasArea(rect) {
  return rect.width > 0 && rect.height > 0
}

function collectClears(top) {
  const range = document.createRange()
  const clears = []
  for (const element of document.querySelectorAll(CLEAR_SELECTOR)) {
    const rect = element.getBoundingClientRect()
    if (hasArea(rect)) clears.push(paddedBox(rect, top))
  }
  for (const element of document.querySelectorAll(TEXT_SELECTOR)) {
    range.selectNodeContents(element)
    for (const rect of range.getClientRects()) if (hasArea(rect)) clears.push(paddedBox(rect, top))
  }
  return clears
}

function figureFor(engine, element, top) {
  const paint = PAINTERS[element.getAttribute(FIGURE_ATTRIBUTE)]
  const rect = element.getBoundingClientRect()
  if (!paint) return null
  const firstCol = Math.max(0, Math.ceil(rect.left / PITCH))
  const firstRow = Math.ceil((rect.top + top) / PITCH)
  const cols = Math.min(engine.grid.cols, Math.floor(rect.right / PITCH)) - firstCol
  const rows = Math.floor((rect.bottom + top) / PITCH) - firstRow
  if (cols < 2 || rows < 2) return null
  if (!engine.waits.has(element)) engine.waits.set(element, { waiting: !!element.closest(WAIT_SELECTOR), since: undefined })
  return { element, paint, firstCol, firstRow, cols, rows }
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
  const hero = figures.find((figure) => figure.paint === PAINTERS.hero)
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
  const { grid } = engine
  const top = scrollTop(engine)
  engine.clears = collectClears(top)
  engine.figures = collectFigures(engine, top)
  engine.heroBottom = heroBottom(engine.figures)
  watchWaits(engine)
  engine.figureTone.fill(0)
  for (let row = grid.base; row < grid.base + grid.rows; row++) markClearance(engine, row)
  engine.dirty = true
  wake(engine)
}

import { PITCH } from '../engine/constants.js'
import { watchWait } from '../engine/reveal.js'
import { openMask } from './clear.js'

const HERO_SELECTOR = '[data-grid-zone="hero"]'

export function heroArea(engine, top) {
  const element = document.querySelector(HERO_SELECTOR)
  if (!element) return null
  const rect = element.getBoundingClientRect()
  const firstCol = 0
  const firstRow = Math.max(0, Math.floor((rect.top + top) / PITCH))
  const cols = engine.grid.cols
  const rows = Math.ceil((rect.bottom + top) / PITCH) - firstRow
  if (rows < 2) return null
  watchWait(engine, element)
  const area = { element, firstCol, firstRow, cols, rows, width: cols * PITCH, height: rows * PITCH }
  area.mask = openMask(element, area, top)
  return area
}

export function heroBottom(engine) {
  const area = engine.heroArea
  return area ? (area.firstRow + area.rows) * PITCH : Infinity
}

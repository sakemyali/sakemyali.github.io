import { PITCH } from '../engine/constants.js'
import { tileAt } from '../engine/grid.js'
import { advanceReveal } from '../engine/reveal.js'
import { ambientValue } from './value.js'

function visibleRows(engine, area) {
  const { grid } = engine
  const top = Math.floor(grid.view.top / PITCH)
  const bottom = Math.ceil((grid.view.top + grid.height) / PITCH)
  return {
    first: Math.max(area.firstRow, top, grid.base),
    last: Math.min(area.firstRow + area.rows - 1, bottom, grid.base + grid.rows - 1),
  }
}

function paintRow(engine, area, row, shown, t) {
  const { ambient, reveal } = engine
  const local = (row - area.firstRow) * area.cols
  for (let col = 0; col < area.cols; col++) {
    const i = tileAt(engine.grid, area.firstCol + col, row)
    if (i < 0) continue
    const open = area.mask[local + col] && reveal[i] < shown
    ambient[i] = open ? ambientValue(area, col, row - area.firstRow, t) : 0
  }
}

export function paintAmbient(engine, now) {
  const { grid } = engine
  const area = engine.heroArea
  if (!area) return { changed: false, live: false }
  const rows = visibleRows(engine, area)
  const seen = rows.first <= rows.last
  const shown = advanceReveal(engine.waits.get(area.element), seen, grid.reduced, now)
  if (!seen) return { changed: false, live: false }
  const t = grid.reduced ? 0 : (now - engine.born) / 1000
  for (let row = rows.first; row <= rows.last; row++) paintRow(engine, area, row, shown, t)
  return { changed: true, live: !grid.reduced }
}

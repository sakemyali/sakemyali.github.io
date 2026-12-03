import { PAINTERS } from '../painters.js'
import { PITCH, SCATTER_MS } from './constants.js'
import { tileAt } from './grid.js'

function revealProgress(held, reduced, now) {
  if (held.waiting || held.since === undefined) return -1
  if (held.since === null || reduced) return 2
  return (now - held.since) / SCATTER_MS
}

function advanceReveal(held, seen, reduced, now) {
  if (held.since === undefined && seen && !held.waiting) held.since = now
  const shown = revealProgress(held, reduced, now)
  if (shown >= 1) held.since = null
  return shown
}

function paintFigure(engine, figure, firstRow, lastRow, shown, time) {
  const { grid, figureTone } = engine
  let changed = false
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = 0; col < figure.cols; col++) {
      const i = tileAt(grid, figure.firstCol + col, row)
      if (i < 0) continue
      const tone = engine.reveal[i] < shown ? figure.paint(col, row - figure.firstRow, figure.cols, figure.rows, time) : 0
      if (figureTone[i] === tone) continue
      figureTone[i] = tone
      changed = true
    }
  }
  return changed
}

export function paintFigures(engine) {
  const { grid } = engine
  const time = grid.reduced ? 0 : (performance.now() - engine.born) / 1000
  const top = Math.floor(grid.view.top / PITCH) - 1
  const bottom = Math.ceil((grid.view.top + grid.height) / PITCH) + 1
  const now = performance.now()
  let changed = false
  let live = false
  for (const figure of engine.figures) {
    const lastFigureRow = figure.firstRow + figure.rows - 1
    const seen = figure.firstRow <= bottom && lastFigureRow >= top
    const shown = advanceReveal(engine.waits.get(figure.element), seen, grid.reduced, now)
    if (shown >= 0 && shown < 1) live = true
    const firstRow = Math.max(figure.firstRow, grid.base)
    const lastRow = Math.min(lastFigureRow, grid.base + grid.rows - 1)
    if (firstRow > lastRow) continue
    if (figure.paint === PAINTERS.hero && seen) live = true
    if (paintFigure(engine, figure, firstRow, lastRow, shown, time)) changed = true
  }
  return { changed, live: live && !grid.reduced }
}

import { MODAL_SELECTOR, PITCH } from './constants.js'
import { tileAt } from './grid.js'
import { advanceReveal } from './reveal.js'

function isStateful(figure) {
  return typeof figure.painter === 'object'
}

function heatReader(engine, figure) {
  const { grid } = engine
  return (col, row) => {
    const i = tileAt(grid, figure.firstCol + col, figure.firstRow + row)
    return i < 0 ? 0 : grid.heat[i]
  }
}

function instanceFor(engine, figure) {
  const held = engine.instances.get(figure.element)
  if (held && held.cols === figure.cols && held.rows === figure.rows) return held
  const instance = { cols: figure.cols, rows: figure.rows, figure: figure.painter.create(figure.cols, figure.rows), stepped: false }
  engine.instances.set(figure.element, instance)
  return instance
}

function isSettled(engine, instance) {
  return engine.grid.reduced && instance.stepped
}

function stepInstance(engine, figure, dt) {
  const instance = instanceFor(engine, figure)
  if (isSettled(engine, instance)) return instance.figure
  instance.figure.step(engine.grid.reduced ? 0 : dt, heatReader(engine, figure))
  instance.stepped = true
  return instance.figure
}

function levelReader(engine, figure, seen, dt, time) {
  if (!isStateful(figure)) return (col, row) => figure.painter(col, row, figure.cols, figure.rows, time)
  const stateful = seen ? stepInstance(engine, figure, dt) : instanceFor(engine, figure).figure
  return (col, row) => stateful.level(col, row)
}

function paintFigure(engine, figure, rows, shown, levelAt) {
  const { grid, figureTone } = engine
  let changed = false
  for (let row = rows.first; row <= rows.last; row++) {
    for (let col = 0; col < figure.cols; col++) {
      const i = tileAt(grid, figure.firstCol + col, row)
      if (i < 0) continue
      const tone = engine.reveal[i] < shown ? levelAt(col, row - figure.firstRow) : 0
      if (figureTone[i] === tone) continue
      figureTone[i] = tone
      changed = true
    }
  }
  return changed
}

function keepsDrawing(figure, seen) {
  return seen && isStateful(figure)
}

export function paintFigures(engine, dt) {
  const { grid } = engine
  const time = grid.reduced ? 0 : (performance.now() - engine.born) / 1000
  const top = Math.floor(grid.view.top / PITCH) - 1
  const bottom = Math.ceil((grid.view.top + grid.height) / PITCH) + 1
  const now = performance.now()
  const held = document.querySelector(MODAL_SELECTOR) !== null
  let changed = false
  let live = false
  for (const figure of engine.figures) {
    const lastFigureRow = figure.firstRow + figure.rows - 1
    const seen = figure.firstRow <= bottom && lastFigureRow >= top
    const shown = advanceReveal(engine.waits.get(figure.element), seen, grid.reduced, now)
    if (shown >= 0 && shown < 1) live = true
    const rows = { first: Math.max(figure.firstRow, grid.base), last: Math.min(lastFigureRow, grid.base + grid.rows - 1) }
    if (rows.first > rows.last) continue
    if (keepsDrawing(figure, seen && !held)) live = true
    if (paintFigure(engine, figure, rows, shown, levelReader(engine, figure, seen && !held, dt, time))) changed = true
  }
  return { changed, live: live && !grid.reduced }
}

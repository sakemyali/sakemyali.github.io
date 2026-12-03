import { FOCUS_ATTRIBUTE, PITCH } from './constants.js'

const POINTER_MARGIN = 4

function isNear(value, size) {
  return value >= -POINTER_MARGIN && value < size + POINTER_MARGIN
}

function pointerIn(engine, figure) {
  const { grid, pointer } = engine
  if (!pointer.inside || pointer.skipped) return null
  const col = Math.floor(pointer.x / PITCH) - figure.firstCol
  const row = Math.floor((pointer.y + grid.view.top) / PITCH) - figure.firstRow
  if (!isNear(col, figure.cols) || !isNear(row, figure.rows)) return null
  return { col, row }
}

export function contextFor(engine, figure) {
  return { focus: figure.element.getAttribute(FOCUS_ATTRIBUTE), pointer: pointerIn(engine, figure) }
}

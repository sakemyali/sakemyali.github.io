const SCATTER_HEAT = 0.12
const SCATTER_CELLS = 7
const SHUFFLES_PER_SECOND = 6

function heatUnder(point, heatAt, size) {
  const col = Math.round(point.col)
  const row = Math.round(point.row)
  if (col < 0 || row < 0 || col >= size.cols || row >= size.rows) return 0
  return heatAt(col, row)
}

export function scatterPoint(point, heatAt, size, turn, clock) {
  const heat = heatUnder(point, heatAt, size)
  if (heat <= SCATTER_HEAT) return point
  const angle = turn + Math.floor(clock * SHUFFLES_PER_SECOND) * 2.39996
  const distance = heat * SCATTER_CELLS
  return { col: point.col + Math.cos(angle) * distance, row: point.row + Math.sin(angle) * distance }
}

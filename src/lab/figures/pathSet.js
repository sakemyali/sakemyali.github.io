export function rowOf(logPrice, layout) {
  return Math.max(0, Math.min(layout.rows - 1, Math.round(layout.start - (logPrice / layout.spread) * layout.room)))
}

function createPath(logPrices, index, layout) {
  return {
    index,
    logPrices,
    rows: logPrices.map((logPrice) => rowOf(logPrice, layout)),
    reached: 0,
    end: logPrices.length,
    knocked: false,
    knockedAge: 0,
  }
}

export function buildPathSet(cols, walks, layout) {
  const { rows, start } = layout
  return { cols, rows, start, layout, paths: walks.map((walk, index) => createPath(walk, index, layout)) }
}

export function completeSet(set) {
  for (const path of set.paths) path.reached = set.cols
}

export function drawnColumns(path) {
  return Math.min(path.reached, path.end)
}

export function stepSpan(row, before) {
  if (before > row) return { top: row, bottom: Math.max(row, before - 1) }
  return { top: Math.min(row, before + 1), bottom: row }
}

export function cellSpan(set, path, col) {
  return stepSpan(path.rows[col], col > 0 ? path.rows[col - 1] : set.start)
}

const MOST_BARS = 12
const FEWEST_BARS = 3
const GAP = 2

export function createLayout(cols, rows) {
  const regionWidth = Math.max(2, Math.floor((cols - GAP) / 2))
  const available = regionWidth - 1
  const count = Math.max(FEWEST_BARS, Math.min(MOST_BARS, rows - 2, available))
  const left = Math.max(0, Math.floor((cols - (2 * regionWidth + GAP)) / 2))
  return {
    cols,
    rows,
    count,
    available,
    top: Math.max(0, Math.floor((rows - count) / 2)),
    rails: { a: left, b: left + regionWidth + GAP },
  }
}

export function barLength(layout, value) {
  return Math.max(1, Math.round((value / layout.count) * layout.available))
}

export function slotPoint(layout, side, index) {
  return { x: layout.rails[side] + 1, row: layout.top + index }
}

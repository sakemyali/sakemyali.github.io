import { HALF, HEAT_FIELDS, PITCH } from './constants.js'

export function createGrid(reduced) {
  const grid = { effects: [], reduced, tileCount: 0, cols: 0, rows: 0, base: 0, width: 0, height: 0, view: { top: 0 }, shake: 0 }
  grid.at = (col, row) => tileAt(grid, col, row)
  grid.near = (x, y, radius, visit) => forEachTileNear(grid, x, y, radius, visit)
  return grid
}

export function scrollTop(engine) {
  return engine.page ? window.scrollY : 0
}

export function tileAt(grid, col, row) {
  if (col < 0 || col >= grid.cols) return -1
  if (row < grid.base || row >= grid.base + grid.rows) return -1
  return (row % grid.rows) * grid.cols + col
}

export function forEachTileNear(grid, x, y, radius, visit) {
  const firstCol = Math.max(0, Math.floor((x - radius) / PITCH))
  const lastCol = Math.min(grid.cols - 1, Math.floor((x + radius) / PITCH))
  const firstRow = Math.max(grid.base, Math.floor((y - radius) / PITCH))
  const lastRow = Math.min(grid.base + grid.rows - 1, Math.floor((y + radius) / PITCH))
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const i = tileAt(grid, col, row)
      const dx = grid.rx[i] + HALF - x
      const dy = grid.ry[i] + HALF - y
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance <= radius) visit(i, dx, dy, distance)
    }
  }
}

function noise(a, b) {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function resetRow(engine, row) {
  const { grid } = engine
  const start = (row % grid.rows) * grid.cols
  const end = start + grid.cols
  for (const field of HEAT_FIELDS) grid[field].fill(0, start, end)
  engine.figureTone.fill(0, start, end)
  engine.overlay.fill(0, start, end)
  engine.ambient.fill(0, start, end)
  for (let col = 0; col < grid.cols; col++) {
    grid.rx[start + col] = col * PITCH
    grid.ry[start + col] = row * PITCH
    engine.grain[start + col] = noise(col, row) - 0.5
    engine.reveal[start + col] = noise(col + 0.53, row + 0.19)
  }
}

export function targetBase(engine) {
  if (!engine.page) return 0
  const margin = Math.ceil(engine.grid.height / PITCH / 2)
  return Math.max(0, Math.floor(scrollTop(engine) / PITCH) - margin)
}

export function scrollRows(engine, next) {
  const { grid } = engine
  const old = grid.base
  if (next === old) return
  grid.base = next
  let from = next
  let to = next + grid.rows
  if (Math.abs(next - old) < grid.rows) {
    if (next > old) from = old + grid.rows
    else to = old
  }
  for (let row = from; row < to; row++) resetRow(engine, row)
  engine.dirty = true
}

function rowsFor(engine, screenRows) {
  if (!engine.page) return screenRows
  return screenRows + 2 * Math.ceil(screenRows / 2) + 1
}

export function allocateTiles(engine) {
  const { grid } = engine
  const cols = Math.ceil(grid.width / PITCH)
  const rows = rowsFor(engine, Math.ceil(grid.height / PITCH))
  const tileCount = cols * rows
  grid.cols = cols
  grid.rows = rows
  grid.tileCount = tileCount
  grid.base = targetBase(engine)
  for (const field of ['rx', 'ry', ...HEAT_FIELDS]) grid[field] = new Float32Array(tileCount)
  engine.order = new Int32Array(tileCount)
  engine.bucket = new Int32Array(tileCount)
  engine.grain = new Float32Array(tileCount)
  engine.reveal = new Float32Array(tileCount)
  engine.figureTone = new Uint8Array(tileCount)
  engine.overlay = new Uint8Array(tileCount)
  engine.ambient = new Float32Array(tileCount)
  grid.effects = []
  for (let row = grid.base; row < grid.base + rows; row++) resetRow(engine, row)
}

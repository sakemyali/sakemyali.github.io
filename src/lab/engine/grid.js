import { BASE_SPRING, CLEAR_EDGE, CLEAR_FULL, CLEAR_FUZZ, FLOAT_FIELDS, HALF, PITCH, SIZE } from './constants.js'

export function createGrid(engine, reduced) {
  const grid = { effects: [], reduced, tileCount: 0, cols: 0, rows: 0, base: 0, width: 0, height: 0, view: { top: 0 }, charge: null, shake: 0 }
  grid.next = () => ++engine.serial
  grid.take = (i, id) => resetTile(grid, i, id)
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

function resetTile(grid, i, id) {
  grid.tag[i] = id
  grid.drive[i] = 0
  grid.wake[i] = 0
  grid.free[i] = 0
  grid.tx[i] = 0
  grid.ty[i] = 0
  grid.drag[i] = 0
  grid.spring[i] = BASE_SPRING
  grid.mode[i] = 0
}

function noise(a, b) {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function gapOutside(start, end, low, high) {
  if (end < low) return low - end
  if (start > high) return start - high
  return 0
}

function markRegion(engine, region, start, top) {
  const { grid, clearance } = engine
  const dy = gapOutside(top, top + SIZE, region.top, region.bottom)
  if (dy > CLEAR_FUZZ) return
  const firstCol = Math.max(0, Math.floor((region.left - CLEAR_FUZZ) / PITCH))
  const lastCol = Math.min(grid.cols - 1, Math.floor((region.right + CLEAR_FUZZ) / PITCH))
  for (let col = firstCol; col <= lastCol; col++) {
    const left = col * PITCH
    const dx = gapOutside(left, left + SIZE, region.left, region.right)
    const i = start + col
    if (dx === 0 && dy === 0) clearance[i] = CLEAR_FULL
    else if (clearance[i] === 0 && dx * dx + dy * dy <= CLEAR_FUZZ * CLEAR_FUZZ) clearance[i] = CLEAR_EDGE
  }
}

export function markClearance(engine, row) {
  const { grid } = engine
  const start = (row % grid.rows) * grid.cols
  engine.clearance.fill(0, start, start + grid.cols)
  for (const region of engine.clears) markRegion(engine, region, start, row * PITCH)
}

function resetRow(engine, row) {
  const { grid } = engine
  const start = (row % grid.rows) * grid.cols
  const end = start + grid.cols
  for (const field of FLOAT_FIELDS) grid[field].fill(0, start, end)
  grid.spring.fill(BASE_SPRING, start, end)
  grid.tag.fill(0, start, end)
  grid.drive.fill(0, start, end)
  grid.mode.fill(0, start, end)
  engine.figureTone.fill(0, start, end)
  if (grid.terrain) {
    grid.terrain.height.fill(0, start, end)
    grid.terrain.rise.fill(0, start, end)
  }
  for (let col = 0; col < grid.cols; col++) {
    grid.rx[start + col] = col * PITCH
    grid.ry[start + col] = row * PITCH
    engine.grain[start + col] = noise(col, row) - 0.5
    engine.dropout[start + col] = noise(col + 0.37, row + 0.71) < 0.55 ? 1 : 0
    engine.reveal[start + col] = noise(col + 0.53, row + 0.19)
  }
  markClearance(engine, row)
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
  for (const field of ['rx', 'ry', 'spring', ...FLOAT_FIELDS]) grid[field] = new Float32Array(tileCount)
  grid.tag = new Int32Array(tileCount)
  grid.drive = new Uint8Array(tileCount)
  grid.mode = new Uint8Array(tileCount)
  engine.order = new Int32Array(tileCount)
  engine.bucket = new Int32Array(tileCount)
  engine.clearance = new Uint8Array(tileCount)
  engine.grain = new Float32Array(tileCount)
  engine.dropout = new Uint8Array(tileCount)
  engine.reveal = new Float32Array(tileCount)
  engine.figureTone = new Uint8Array(tileCount)
  grid.effects = []
  grid.knot = null
  grid.terrain = null
  for (let row = grid.base; row < grid.base + rows; row++) resetRow(engine, row)
}

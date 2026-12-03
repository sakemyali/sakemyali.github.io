import { gaussian, seeded } from '../lib/pixel.js'

const memo = new Map()
const PERIOD = 9

const FIELD = [
  [0.36, 0.28],
  [0.53, 0.23],
  [0.66, 0.4],
  [0.63, 0.69],
  [0.43, 0.76],
  [0.32, 0.56],
]

function remember(key, make) {
  let grid = memo.get(key)
  if (!grid) {
    if (memo.size > 24) memo.clear()
    grid = make()
    memo.set(key, grid)
  }
  return grid
}

function walkHeights(cols, random, knot) {
  const knots = [0]
  for (let k = 1; k * knot < cols + knot; k++) knots.push(knots[k - 1] + 0.08 + gaussian(random))
  const heights = []
  for (let col = 0; col < cols; col++) {
    const k = Math.floor(col / knot)
    const fraction = col / knot - k
    heights.push(knots[k] + (knots[k + 1] - knots[k]) * fraction)
  }
  return heights
}

function widestSpread(walks) {
  let spread = 0.001
  for (const walk of walks) for (const height of walk) spread = Math.max(spread, Math.abs(height))
  return spread
}

function walkTone(index) {
  if (index === 0) return 4
  return index % 2 ? 3 : 2
}

function drawWalk(grid, walk, index, layout) {
  const { cols, rows, start, spread, room, thick } = layout
  const tone = walkTone(index)
  const extra = index === 0 ? thick - 1 : 0
  let before = start
  for (let col = 0; col < cols; col++) {
    const row = Math.max(0, Math.min(rows - 1, Math.round(start - (walk[col] / spread) * room)))
    const last = Math.min(rows - 1, Math.max(row, before) + extra)
    for (let filled = Math.min(row, before); filled <= last; filled++) grid[filled * cols + col] = tone
    before = row
  }
}

function fan(cols, rows, seed, count) {
  const random = seeded(seed)
  const start = Math.round((rows - 1) * 0.58)
  const knot = Math.max(2, Math.round(cols / 9))
  const walks = Array.from({ length: count }, () => walkHeights(cols, random, knot))
  const layout = {
    cols,
    rows,
    start,
    spread: widestSpread(walks),
    room: Math.max(1, Math.min(start, rows - 1 - start) + Math.floor(rows * 0.12)),
    thick: rows >= 26 ? 2 : 1,
  }
  const grid = new Uint8Array(cols * rows)
  for (let col = 1; col < cols; col += 2) grid[start * cols + col] = 1
  for (let index = count - 1; index >= 0; index--) drawWalk(grid, walks[index], index, layout)
  return grid
}

function heroWalkCount(rows) {
  if (rows >= 26) return 7
  if (rows >= 18) return 6
  return 5
}

function heroFan(cols, rows, epoch) {
  return remember(`hero:${cols}:${rows}:${epoch}`, () => fan(cols, rows, 9001 + epoch * 7919, heroWalkCount(rows)))
}

function hero(col, row, cols, rows, time) {
  const epoch = Math.floor(time / PERIOD)
  const front = ((time - epoch * PERIOD) / (PERIOD * 0.55)) * cols
  const grid = col < front ? heroFan(cols, rows, epoch) : heroFan(cols, rows, epoch - 1)
  return grid[row * cols + col]
}

function options(col, row, cols, rows) {
  return remember(`options:${cols}:${rows}`, () => fan(cols, rows, 311, 4))[row * cols + col]
}

function layers(col, row, cols, rows) {
  const meter = Math.max(1, Math.round(cols * 0.17))
  const barEnd = cols - meter - 2
  const fromBottom = rows - 1 - row
  if (col >= cols - meter) return fromBottom < Math.ceil(rows * 0.7) ? 3 : 0
  if (col > barEnd || fromBottom % 2 === 1) return 0
  const layer = fromBottom / 2
  const total = Math.ceil(rows / 2)
  const on = Math.max(1, total - 1)
  if (layer >= on) return 1
  return layer === on - 1 ? 4 : 3
}

function chain(col, row, cols, rows) {
  const count = cols >= 9 ? 3 : 2
  const gap = 1
  const width = Math.max(3, Math.floor((cols - gap * (count - 1)) / count))
  const height = Math.max(3, Math.round(rows * 0.56))
  const top = Math.floor((rows - height) / 2)
  const mid = top + Math.floor(height / 2)
  const slot = Math.floor(col / (width + gap))
  const x = col - slot * (width + gap)
  if (slot >= count) return 0
  if (x >= width) return row === mid && slot < count - 1 ? 2 : 0
  if (row < top || row >= top + height) return 0
  const edge = x === 0 || x === width - 1 || row === top || row === top + height - 1
  if (slot === count - 1) return edge ? 4 : 0
  if (edge) return 3
  return row === mid && x > 0 && x < width - 1 ? 1 : 0
}

function inside(x, y) {
  let hit = false
  for (let i = 0; i < FIELD.length; i++) {
    const [ax, ay] = FIELD[i]
    const [bx, by] = FIELD[(i + FIELD.length - 1) % FIELD.length]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}

function onBorder(across, down, cols, rows) {
  const stepAcross = 1 / cols
  const stepDown = 1 / rows
  return !inside(across - stepAcross, down) || !inside(across + stepAcross, down) || !inside(across, down - stepDown) || !inside(across, down + stepDown)
}

function heightBand(height) {
  if (height > 0.78) return 3
  if (height > 0.52) return 2
  if (height > 0.3) return 1
  return 0
}

function terrain(col, row, cols, rows) {
  const across = (col + 0.5) / cols
  const down = (row + 0.5) / rows
  if (inside(across, down) && onBorder(across, down, cols, rows)) return 4
  return heightBand(0.5 + 0.28 * Math.sin(across * 7.1 + down * 2.3) + 0.22 * Math.sin(down * 9.7 - across * 3.1))
}

function terminal(col, row, cols, rows) {
  if (row === 0) return 3
  if (col === 0 || col === cols - 1 || row === rows - 1) return 3
  const lines = [0.7, 0.45, 0.6, 0.35]
  const line = (row - 2) / 2
  if (row >= 2 && (row - 2) % 2 === 0 && line < lines.length && row < rows - 2) {
    return col >= 2 && col < 2 + Math.round((cols - 4) * lines[line]) ? 2 : 0
  }
  if (row === rows - 2 || (row === rows - 3 && rows < 7)) {
    if (col === 2) return 4
    if (col === 4) return 3
  }
  return 0
}

function pipeline(col, row, cols, rows) {
  const mid = Math.floor(rows / 2)
  const segment = Math.max(2, Math.floor((cols - 2) / 3))
  const period = segment + 1
  const slot = Math.floor(col / period)
  const x = col - slot * period
  if (row === 1 && col < Math.round(cols * 0.6)) return 1
  if (slot < 3 && x === segment && slot < 2) return Math.abs(row - mid) <= 1 ? 4 : 0
  if (slot < 3 && x < segment && row === mid) return 3
  if (row === rows - 2) {
    if (col === 0) return 4
    if (col >= 2 && col < 2 + Math.round((cols - 3) * 0.55)) return 2
  }
  return 0
}

export const PAINTERS = {
  hero,
  'options-pricing': options,
  'layered-security-bench': layers,
  fyp: chain,
  ichack26: terrain,
  japonette: terminal,
  minishell: pipeline,
}

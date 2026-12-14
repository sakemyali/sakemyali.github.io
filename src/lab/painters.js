import { gaussian, seeded } from '../lib/pixel.js'
import { widestSpread } from './figures/randomWalk.js'
import { createStackSort } from './figures/stackSort/index.js'

const memo = new Map()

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

function options(col, row, cols, rows) {
  return remember(`options:${cols}:${rows}`, () => fan(cols, rows, 311, 4))[row * cols + col]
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
  'push-swap': { create: createStackSort },
  'options-pricing': options,
  japonette: terminal,
  minishell: pipeline,
}

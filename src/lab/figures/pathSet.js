import { seeded } from '../../lib/pixel.js'
import { logPricePath, widestSpread } from './randomWalk.js'

function pathCount(rows) {
  if (rows >= 26) return 12
  if (rows >= 18) return 10
  return 8
}

export function rowOf(logPrice, layout) {
  return Math.max(0, Math.min(layout.rows - 1, Math.round(layout.start - (logPrice / layout.spread) * layout.room)))
}

function createPath(logPrices, index, layout) {
  return {
    index,
    logPrices,
    rows: logPrices.map((logPrice) => rowOf(logPrice, layout)),
    tone: index % 2 ? 3 : 2,
    reached: 0,
    end: logPrices.length,
    knocked: false,
    knockedAge: 0,
  }
}

export function createPathSet(cols, rows, epoch) {
  const random = seeded(9001 + epoch * 7919)
  const walks = Array.from({ length: pathCount(rows) }, () => logPricePath(cols, random))
  const start = Math.round((rows - 1) * 0.58)
  const room = Math.max(1, Math.min(start, rows - 1 - start) + Math.floor(rows * 0.12))
  const layout = { rows, start, spread: widestSpread(walks), room }
  return { cols, rows, start, layout, extra: rows >= 26 ? 1 : 0, paths: walks.map((walk, index) => createPath(walk, index, layout)) }
}

export function completeSet(set) {
  for (const path of set.paths) path.reached = set.cols
}

export function drawOrder(set, path, col) {
  return path.index * set.cols + col
}

export function drawnColumns(path) {
  return Math.min(path.reached, path.end)
}

export function cellSpan(set, path, col) {
  const row = path.rows[col]
  const before = col > 0 ? path.rows[col - 1] : set.start
  return { top: Math.min(row, before), bottom: Math.max(row, before) }
}

export function allStartedKnocked(set) {
  const started = set.paths.filter((path) => path.reached > 0 || path.knocked)
  return started.length > 0 && started.every((path) => path.knocked)
}

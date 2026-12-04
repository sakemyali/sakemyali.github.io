import { cellSpan, drawnColumns } from './pathSet.js'

const KNOCK_HEAT = 0.45
const FLARE_COLUMNS = 3
const COOL_SECONDS = 1

function isHotColumn(set, path, col, heatAt) {
  const { top, bottom } = cellSpan(set, path, col)
  for (let row = top; row <= bottom; row++) if (heatAt(col, row) > KNOCK_HEAT) return true
  return false
}

export function contactColumn(set, path, heatAt, from, to) {
  for (let col = from; col < to; col++) if (isHotColumn(set, path, col, heatAt)) return col
  return -1
}

export function knockOut(path, col) {
  path.end = col
  path.knocked = true
  path.knockedAge = 0
}

export function knockDrawnPaths(set, heatAt) {
  for (const path of set.paths) {
    if (path.knocked) continue
    const col = contactColumn(set, path, heatAt, 0, drawnColumns(path))
    if (col >= 0) knockOut(path, col)
  }
}

export function coolKnocked(set, seconds) {
  for (const path of set.paths) if (path.knocked) path.knockedAge += seconds
}

export function isFlaring(path, col) {
  return path.knocked && col >= path.end - FLARE_COLUMNS
}

export function flareTone(path) {
  const warmth = 1 - path.knockedAge / COOL_SECONDS
  if (warmth <= 0) return 0
  if (warmth > 0.66) return 4
  if (warmth > 0.33) return 3
  return 2
}

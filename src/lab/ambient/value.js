import { PITCH } from '../engine/constants.js'
import { baseField, coreField, shimmer } from './field.js'
import { cellHash } from './hash.js'
import { islandAt, presence, smoothstep } from './shape.js'

const ISLAND_GAIN = 0.95
const FRINGE = 0.16
const RAGGED = 0.14

function warmth(base, core, depth) {
  const body = 0.33 + 0.72 * Math.pow(base, 1.6) + 0.26 * core
  return 0.3 + 0.62 * body * depth
}

export function ambientValue(area, col, row, t) {
  const u = ((col + 0.5) * PITCH) / area.width
  const v = ((row + 0.5) * PITCH) / area.height
  const margin = presence(u, v, col) * ISLAND_GAIN - islandAt(u, v, t) + (cellHash(col, row) - 0.5) * RAGGED
  if (margin <= 0) return 0
  const depth = smoothstep(0, FRINGE, margin)
  return Math.max(0, warmth(baseField(u, v, t), coreField(u, v, t), depth) + shimmer(col, row, t))
}

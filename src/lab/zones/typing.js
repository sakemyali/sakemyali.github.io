import { noise } from '../engine/grid.js'
import { HOT } from './schedule.js'

const LINE_GAP = 2
const CHAR_HOLD = 0.012

function mark(wave, col, row) {
  if ((row - wave.row) % LINE_GAP !== 0 || col < wave.col) return 0
  const length = 18 + Math.floor(noise(row, 3.1) * 40)
  if (col - wave.col > length || noise(col * 0.9, row * 1.7) < 0.17) return 0
  return HOT
}

export const typing = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave, col) => 0.35 + (col - wave.col) * CHAR_HOLD,
}

import { noise } from '../engine/grid.js'
import { HOT } from './schedule.js'

const LINE_ROWS = 3
const SPACE = 0.2
const READ_HOLD = 0.9

function mark(wave, col, row) {
  if (row % LINE_ROWS !== 0 || noise(col * 1.1, row * 0.7) < SPACE) return 0
  return HOT
}

export const paper = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave, col) => 0.3 + (READ_HOLD * col) / wave.cols,
}

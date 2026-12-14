import { raggedHold } from './schedule.js'

const LEVEL_ROWS = 4

function mark(wave, col, row) {
  const offset = Math.abs(row - wave.row)
  if (offset % LEVEL_ROWS === LEVEL_ROWS - 1) return 0
  return Math.max(0.48, 0.92 - 0.07 * Math.floor(offset / LEVEL_ROWS))
}

export const orderBook = {
  glow: 0.35,
  peak: 1,
  mark,
  hold: (wave) => raggedHold(wave.charge),
}

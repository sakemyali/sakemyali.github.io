import { noise } from '../engine/grid.js'

const STEP_COLS = 7
const BAND_ROWS = 5
const LEVELS = [0.5, 0.7, 0.92]
const SETTLE = 0.55

function school(col) {
  return ((Math.floor(col / STEP_COLS) % LEVELS.length) + LEVELS.length) % LEVELS.length
}

function mark(wave, col, row) {
  const band = (((row + Math.floor(col / STEP_COLS)) % BAND_ROWS) + BAND_ROWS) % BAND_ROWS
  return band < 2 ? LEVELS[school(col)] : 0
}

export const steps = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave, col, row) => 0.35 + SETTLE * school(col) + 0.1 * noise(col, row),
}

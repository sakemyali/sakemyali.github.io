import { HOT, raggedHold } from './schedule.js'

const SPACING = 6

function mark(wave, col, row) {
  const across = (col - wave.col) % SPACING === 0
  const down = (row - wave.row) % SPACING === 0
  if (across && down) return 0.92
  return across || down ? HOT : 0
}

export const pipes = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave) => raggedHold(wave.charge),
}

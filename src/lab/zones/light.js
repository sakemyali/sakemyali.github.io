import { PITCH } from '../engine/constants.js'

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const PEAK = 0.95
const FLOOR = 0.3

export function lightLevel(distance, falloff) {
  return PEAK / (1 + (distance / falloff) ** 2)
}

function mark(wave, col, row, dx, dy, distance) {
  const level = lightLevel(distance, PITCH * (9 + 22 * wave.charge))
  if (level < FLOOR) return 0
  const threshold = (BAYER[(row & 3) * 4 + (col & 3)] + 0.5) / 16
  return threshold > (level - FLOOR) / (PEAK - FLOOR) + 0.15 ? 0 : level
}

export const light = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave, col, row, level) => 0.3 + 1.2 * level,
}

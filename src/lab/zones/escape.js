import { mandelbrot } from '../../figures/fractol/escape.js'
import { PITCH } from '../engine/constants.js'
import { HOT } from './schedule.js'

const LIMIT = 28
const CENTRE = -0.6
const SPAN = 1.5
const LEVELS = [0.46, HOT, 0.82, 0.95]

export function escapeBand(count) {
  if (count >= LIMIT) return LEVELS.length
  return count % LEVELS.length
}

function mark(wave, col, row, dx, dy, distance) {
  const radius = PITCH * (22 + 34 * wave.charge)
  if (distance > radius) return 0
  const band = escapeBand(mandelbrot(CENTRE + (dx / radius) * SPAN, (dy / radius) * SPAN, LIMIT))
  return band === 0 ? 0 : LEVELS[band - 1]
}

export const escape = {
  glow: 0.3,
  peak: 1,
  mark,
  hold: (wave, col, row, level) => 0.3 + 1.4 * level,
}

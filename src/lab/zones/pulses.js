import { PITCH } from '../engine/constants.js'
import { HOT, raggedHold } from './schedule.js'

const STEP = 6 * PITCH
const RING_HALF = 0.75 * PITCH

function mark(wave, col, row, dx, dy, distance) {
  return Math.abs(distance - Math.round(distance / STEP) * STEP) <= RING_HALF ? HOT : 0
}

export const pulses = {
  glow: 0.35,
  peak: 1,
  mark,
  hold: (wave) => raggedHold(wave.charge),
}

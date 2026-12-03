import { PITCH } from '../engine/constants.js'
import { cellEntry, HOT, playSchedule, scheduleTiles } from './schedule.js'

const STEP = 6 * PITCH
const BEAT = 0.17
const RING_HALF = 0.75 * PITCH

function arrival(wave, col, row, dx, dy, distance) {
  const ring = Math.round(distance / STEP)
  if (ring > wave.rings || Math.abs(distance - ring * STEP) > RING_HALF) return null
  return cellEntry(col, row, ring * BEAT, HOT, wave.charge)
}

function fire(grid, x, y, charge) {
  const wave = { x, y, charge, rings: 3 + Math.round(8 * charge) }
  playSchedule(grid, scheduleTiles(grid, wave, arrival))
}

export const pulses = {
  key: '4',
  name: 'Pulses',
  line: 'Instead of a smooth wave, separate rings hop outward on a beat, one month-sized step at a time.',
  colour: 'one hot band per ring',
  fire,
}

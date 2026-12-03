import { PITCH } from '../engine/constants.js'
import { cellEntry, playSchedule, scheduleTiles } from './schedule.js'

const SHELL = 5 * PITCH
const BOUNDARY = 0.5 * PITCH
const SPEED = 700
const START = 0.97
const FAINTEST = 0.33

function arrival(wave, col, row, dx, dy, distance) {
  const shell = Math.floor(distance / SHELL)
  if (shell > 0 && distance - shell * SHELL < BOUNDARY) return null
  const level = START * wave.kept ** shell
  if (level < FAINTEST) return null
  return cellEntry(col, row, distance / SPEED, level, wave.charge)
}

function fire(grid, x, y, charge) {
  const wave = { x, y, charge, kept: 0.7 + 0.15 * charge }
  playSchedule(grid, scheduleTiles(grid, wave, arrival))
}

export const shells = {
  key: '5',
  name: 'Shells',
  line: 'Concentric layers around the press each take a share of the heat as the wave crosses them, so it visibly weakens layer by layer.',
  colour: 'heat left after each layer',
  fire,
}

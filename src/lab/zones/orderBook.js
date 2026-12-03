import { PITCH } from '../engine/constants.js'
import { cellEntry, playSchedule, scheduleTiles } from './schedule.js'

const LEVEL_ROWS = 4
const LEVEL_DELAY = 0.13
const ACROSS_SPEED = 1900

function arrival(wave, col, row, dx) {
  const offset = Math.abs(row - wave.row)
  if (offset % LEVEL_ROWS === LEVEL_ROWS - 1) return null
  const level = Math.floor(offset / LEVEL_ROWS)
  if (level >= wave.levels || Math.abs(dx) > wave.across) return null
  return cellEntry(col, row, level * LEVEL_DELAY + Math.abs(dx) / ACROSS_SPEED, Math.max(0.48, 0.92 - 0.07 * level), wave.charge)
}

function fire(grid, x, y, charge) {
  const wave = { x, y, charge, row: Math.floor(y / PITCH), levels: 3 + Math.round(9 * charge), across: (0.35 + 0.65 * charge) * grid.width }
  playSchedule(grid, scheduleTiles(grid, wave, arrival))
}

export const orderBook = {
  key: '3',
  name: 'Order book',
  line: 'The heat runs sideways fast and steps up and down slowly, one level of rows at a time, like the depth of an order book filling outward from the touch.',
  colour: 'depth, hottest at the top of the book',
  fire,
}

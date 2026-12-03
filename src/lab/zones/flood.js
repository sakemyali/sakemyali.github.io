import { cellEntry, HOT, playSchedule, scheduleTiles } from './schedule.js'

function arrival(wave, col, row, dx, dy, distance) {
  if (distance > wave.reach) return null
  return cellEntry(col, row, distance / wave.speed, HOT, wave.charge)
}

function fire(grid, x, y, charge) {
  const diagonal = Math.hypot(grid.width, grid.height)
  const wave = { x, y, charge, reach: (0.35 + 0.65 * charge) * diagonal, speed: 1.1 * diagonal }
  playSchedule(grid, scheduleTiles(grid, wave, arrival))
}

export const flood = {
  key: '2',
  name: 'Flood',
  line: 'The wave turns every cell it passes to one hot band behind a brighter front; the cells hold, then dissolve back to white one by one.',
  colour: 'one hot band with a bright front',
  fire,
}

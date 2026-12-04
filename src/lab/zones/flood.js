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
  fire,
}

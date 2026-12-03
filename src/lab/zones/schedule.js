import { HALF, PITCH } from '../engine/constants.js'
import { tileAt } from '../engine/grid.js'

export const HOT = 0.65
const FRONT_TIME = 0.025
const FRONT_LIFT = 0.32

function raggedHold(charge) {
  return 0.5 + 0.8 * charge + 1.4 * Math.random()
}

export function cellEntry(col, row, at, level, charge) {
  return { col, row, at, level, hold: raggedHold(charge) }
}

export function scheduleTiles(grid, wave, arrival) {
  const entries = []
  for (let row = grid.base; row < grid.base + grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const dx = col * PITCH + HALF - wave.x
      const dy = row * PITCH + HALF - wave.y
      const entry = arrival(wave, col, row, dx, dy, Math.sqrt(dx * dx + dy * dy))
      if (entry) entries.push(entry)
    }
  }
  return entries
}

function lightEntry(grid, entry) {
  const i = tileAt(grid, entry.col, entry.row)
  if (i < 0) return
  grid.heat[i] = Math.min(1, Math.max(grid.heat[i], entry.level + FRONT_LIFT))
  grid.keep[i] = entry.level
  grid.burn[i] = entry.hold
}

function settleEntry(grid, entry) {
  const i = tileAt(grid, entry.col, entry.row)
  if (i < 0) return
  if (grid.heat[i] > grid.keep[i]) grid.heat[i] = grid.keep[i]
}

function stepSchedule(play, grid, dt) {
  const { entries } = play
  play.time += dt
  while (play.lit < entries.length && entries[play.lit].at <= play.time) {
    lightEntry(grid, entries[play.lit])
    play.lit++
  }
  while (play.settled < play.lit && entries[play.settled].at <= play.time - FRONT_TIME) {
    settleEntry(grid, entries[play.settled])
    play.settled++
  }
  return play.settled < entries.length
}

export function playSchedule(grid, entries) {
  entries.sort((earlier, later) => earlier.at - later.at)
  const play = { entries, lit: 0, settled: 0, time: 0 }
  grid.effects.push({ step: (current, dt) => stepSchedule(play, current, dt) })
}

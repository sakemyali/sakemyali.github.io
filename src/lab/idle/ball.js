import { PITCH } from '../engine/constants.js'
import { addHeat } from '../engine/heat.js'
import { playSchedule, scheduleTiles } from '../zones/schedule.js'

const BALL_SPEED = 520
const STAMP_SPACING = 0.6 * PITCH
const CORE_SIGMA = 1.1 * PITCH
const CORE_HEAT = 0.7
const BURST_INNER = 1.5 * PITCH
const BURST_RADIUS = 5 * PITCH
const BURST_SPEED = 160
const BURST_LEVEL = 0.62
const BURST_HOLD = 0.18

function stampCore(grid, ball, along) {
  addHeat(grid, ball.from.x + ball.unitX * along, ball.from.y + ball.unitY * along, CORE_SIGMA, CORE_HEAT)
}

function burstArrival(wave, col, row, dx, dy, distance) {
  if (distance < BURST_INNER || distance > BURST_RADIUS) return null
  return { col, row, at: distance / BURST_SPEED, level: BURST_LEVEL, hold: BURST_HOLD }
}

function burst(grid, point) {
  playSchedule(grid, scheduleTiles(grid, { x: point.x, y: point.y }, burstArrival))
}

function stepBall(ball, grid, dt) {
  const travelled = Math.min(ball.length, ball.travelled + BALL_SPEED * dt)
  for (let along = ball.stamped + STAMP_SPACING; along <= travelled; along += STAMP_SPACING) {
    stampCore(grid, ball, along)
    ball.stamped = along
  }
  ball.travelled = travelled
  if (travelled < ball.length) return true
  stampCore(grid, ball, ball.length)
  burst(grid, ball.to)
  return false
}

export function launchBall(grid, from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const ball = { from, to, length, unitX: (to.x - from.x) / length, unitY: (to.y - from.y) / length, travelled: 0, stamped: -STAMP_SPACING }
  grid.effects.push({ step: (current, dt) => stepBall(ball, current, dt) })
}

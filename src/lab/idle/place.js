import { PITCH } from '../engine/constants.js'
import { chargeRadius } from '../zones/charge.js'
import { BEAD, snap } from './beads.js'
import { AUTO_CHARGE } from './levels.js'
import { CHARGE_POINT, PALM_POINT, SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js'

const RUN_SPEED = 460
const REACH = 260
const MIN_REACH = chargeRadius(AUTO_CHARGE) + PITCH
const BEHIND_PALM = PALM_POINT.col * BEAD + PITCH

function offsetFor(point, facing) {
  return (facing > 0 ? point.col : SPRITE_WIDTH - point.col) * BEAD
}

function handPoint(fighter, point) {
  return { x: fighter.x + offsetFor(point, fighter.facing), y: fighter.y + point.row * BEAD }
}

export function palmPoint(fighter) {
  return handPoint(fighter, PALM_POINT)
}

export function chargePoint(fighter) {
  return handPoint(fighter, CHARGE_POINT)
}

export function pointerPoint(engine) {
  return { x: engine.pointer.x, y: engine.pointer.y + engine.grid.view.top }
}

function reachFor(grid, pointerX, facing) {
  const room = facing > 0 ? pointerX : grid.width - pointerX
  return Math.min(REACH, room - BEHIND_PALM)
}

function stopFor(pointerX, reach, facing) {
  const stop = (pointerX - facing * reach - offsetFor(PALM_POINT, facing)) / BEAD
  return (facing > 0 ? Math.ceil(stop) : Math.floor(stop)) * BEAD
}

function topFor(grid, pointerY) {
  const highest = Math.ceil(grid.view.top / BEAD) * BEAD
  const lowest = Math.floor((grid.view.top + grid.height) / BEAD - SPRITE_HEIGHT) * BEAD
  return Math.max(highest, Math.min(lowest, snap(pointerY - PALM_POINT.row * BEAD)))
}

export function planRun(engine, now) {
  const { grid } = engine
  const pointer = pointerPoint(engine)
  const facing = pointer.x < grid.width / 2 ? -1 : 1
  const reach = reachFor(grid, pointer.x, facing)
  if (reach < MIN_REACH) return null
  return {
    phase: 'run',
    phaseTime: 0,
    throws: 0,
    startedAt: now,
    facing,
    x: facing > 0 ? -SPRITE_WIDTH * BEAD : grid.width,
    y: topFor(grid, pointer.y),
    stopX: stopFor(pointer.x, reach, facing),
  }
}

export function stepRun(fighter, dt) {
  fighter.x += fighter.facing * RUN_SPEED * dt
  const arrived = fighter.facing > 0 ? fighter.x >= fighter.stopX : fighter.x <= fighter.stopX
  if (arrived) fighter.x = fighter.stopX
  return arrived
}

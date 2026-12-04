import { PITCH } from '../engine/constants.js'
import { chargeRadius } from '../zones/charge.js'
import { BEAD, snap } from './beads.js'
import { AUTO_CHARGE } from './levels.js'
import { CHARGE_POINT, PALM_POINT, SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js'

const WALK_SPEED = 55
const WALK_DISTANCE = 8 * PITCH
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
  if (lowest < highest) return null
  return Math.max(highest, Math.min(lowest, snap(pointerY - PALM_POINT.row * BEAD)))
}

function startFor(width, stopX, facing) {
  const rightmost = Math.floor(width / BEAD - SPRITE_WIDTH) * BEAD
  return Math.max(0, Math.min(rightmost, stopX - facing * WALK_DISTANCE))
}

export function planWalk(engine, now) {
  const { grid } = engine
  const pointer = pointerPoint(engine)
  const facing = pointer.x < grid.width / 2 ? -1 : 1
  const reach = reachFor(grid, pointer.x, facing)
  const y = topFor(grid, pointer.y)
  if (reach < MIN_REACH || y === null) return null
  const stopX = stopFor(pointer.x, reach, facing)
  return {
    phase: 'appear',
    phaseTime: 0,
    throws: 0,
    startedAt: now,
    facing,
    x: startFor(grid.width, stopX, facing),
    y,
    stopX,
  }
}

export function stepWalk(fighter, dt) {
  fighter.phaseTime += dt
  const remaining = Math.abs(fighter.stopX - fighter.x)
  if (remaining <= WALK_SPEED * dt) {
    fighter.x = fighter.stopX
    return true
  }
  fighter.x += fighter.facing * WALK_SPEED * dt
  return false
}

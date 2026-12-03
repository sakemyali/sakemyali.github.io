import { PITCH } from '../engine/constants.js'
import { PALM_ROW, SPRITE_WIDTH } from './sprites.js'

const RUN_SPEED = 156 / PITCH
const GAP = 3 * SPRITE_WIDTH

function gapFor(available) {
  return Math.min(GAP, Math.max(4, available - SPRITE_WIDTH))
}

function stopLeft(grid, pointerCol, facing) {
  if (facing > 0) return pointerCol - gapFor(pointerCol) - SPRITE_WIDTH
  return pointerCol + gapFor(grid.cols - 1 - pointerCol)
}

export function planRun(grid, pointer, now) {
  const pointerCol = Math.floor(pointer.x / PITCH)
  const pointerRow = Math.floor((pointer.y + grid.view.top) / PITCH)
  const facing = pointer.x < grid.width / 2 ? -1 : 1
  return {
    phase: 'run',
    phaseTime: 0,
    throws: 0,
    stamped: null,
    startedAt: now,
    facing,
    top: pointerRow - PALM_ROW,
    left: facing > 0 ? -SPRITE_WIDTH : grid.cols,
    stopLeft: stopLeft(grid, pointerCol, facing),
  }
}

export function stepRun(fighter, dt) {
  fighter.left += fighter.facing * RUN_SPEED * dt
  const arrived = fighter.facing > 0 ? fighter.left >= fighter.stopLeft : fighter.left <= fighter.stopLeft
  if (arrived) fighter.left = fighter.stopLeft
  return arrived
}

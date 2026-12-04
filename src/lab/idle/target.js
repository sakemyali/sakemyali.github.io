import { ballOfRadius, heatBall } from '../zones/charge.js'
import { BEAD } from './beads.js'
import { AUTO_CHARGE } from './levels.js'
import { BALL_WIDTH } from './sprites.js'

export const TARGET_RADIUS = (BALL_WIDTH * BEAD) / 2
const TARGET = ballOfRadius(TARGET_RADIUS, AUTO_CHARGE)

export function heatTarget(grid, point, growth, dt) {
  if (growth <= 0) return
  heatBall(grid, point.x, point.y, { sigma: TARGET.sigma * growth, core: TARGET.core }, dt)
}

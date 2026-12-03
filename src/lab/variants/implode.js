import { clamp } from '../../lib/motion.js'
import { HALF, HUE_FROM_SPEED, UNIT } from '../engine/constants.js'
import { paintTile } from './paint.js'

function ray(theta) {
  return 0.35 + 0.65 * Math.abs(Math.cos(theta * 4.5)) ** 3
}

function gatherTile(grid, i, knot) {
  grid.take(i, knot.id)
  grid.spring[i] = 7
  grid.mode[i] = HUE_FROM_SPEED
  knot.cells.push(i)
}

function hold(grid, x, y, charge) {
  if (!grid.knot) grid.knot = { id: grid.next(), cells: [], radius: 0 }
  const knot = grid.knot
  const radius = (4 + 8 * charge) * UNIT
  knot.radius = radius
  const pull = Math.min(0.85, 0.15 + 1.2 * charge)
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    if (grid.tag[i] !== knot.id) gatherTile(grid, i, knot)
    const strength = pull * (1 - (distance / radius) ** 2)
    grid.tx[i] = -dx * strength - dy * strength * 0.3
    grid.ty[i] = -dy * strength + dx * strength * 0.3
    grid.tint[i] = 1
  })
}

function burstTile(grid, i, blast) {
  const dx = grid.rx[i] + HALF + grid.ox[i] - blast.x
  const dy = grid.ry[i] + HALF + grid.oy[i] - blast.y
  const home = Math.hypot(grid.rx[i] + HALF - blast.x, grid.ry[i] + HALF - blast.y)
  const distance = Math.sqrt(dx * dx + dy * dy) || 1
  const theta = Math.atan2(dy, dx)
  const speed = (500 + 1500 * blast.power) * (0.35 + 0.65 * clamp(1 - home / blast.radius)) * ray(theta) * (0.85 + 0.3 * Math.random())
  grid.take(i, blast.id)
  grid.vx[i] = (dx / distance) * speed
  grid.vy[i] = (dy / distance) * speed
  grid.free[i] = 0.26 + 0.16 * blast.power
  grid.drag[i] = 3.2
  grid.spring[i] = 6.5
  grid.mode[i] = HUE_FROM_SPEED
  grid.tint[i] = 1
}

function releaseKnot(grid, knot, blast) {
  if (!knot) return
  for (const i of knot.cells) if (grid.tag[i] === knot.id) burstTile(grid, i, blast)
}

function fire(grid, x, y, power) {
  const knot = grid.knot
  grid.knot = null
  const id = grid.next()
  const radius = Math.max(knot ? knot.radius : 0, (3 + 6 * power) * UNIT)
  const blast = { id, x, y, radius, power }
  releaseKnot(grid, knot, blast)
  grid.near(x, y, radius, (i) => {
    if (grid.tag[i] !== id) burstTile(grid, i, blast)
  })
}

function still(grid, x, y, power) {
  const radius = (4 + 8 * power) * UNIT
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    if (ray(Math.atan2(dy, dx)) > 0.6) paintTile(grid, i, 1 - distance / radius)
  })
}

export const implode = {
  key: '3',
  name: 'Implode, then burst',
  line: 'Holding draws the cells around the press into a tight, slowly turning knot; letting go flings them out as a nine-pointed starburst before they spring home.',
  colour: 'speed',
  hold,
  fire,
  still,
}

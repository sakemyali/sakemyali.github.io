import { HALF, HUE_FROM_DISTANCE, UNIT } from '../engine/constants.js'
import { paintTile } from './paint.js'

const OUT_SPEED = 1500
const BACK_SPEED = 1500

function farthestCorner(grid, x, y) {
  const top = grid.view.top - y
  const bottom = grid.view.top + grid.height - y
  return Math.max(Math.hypot(x, top), Math.hypot(grid.width - x, top), Math.hypot(x, bottom), Math.hypot(grid.width - x, bottom))
}

function throwTile(grid, i, ring, dx, dy, distance, speed) {
  grid.take(i, ring.id)
  const scale = speed / (distance || 1)
  grid.wake[i] = distance / OUT_SPEED + 0.0001
  grid.kickX[i] = dx * scale
  grid.kickY[i] = dy * scale
  grid.drag[i] = 4.5
  grid.queuedFree[i] = Math.max(0.12, ring.start + (ring.far - distance) / BACK_SPEED - distance / OUT_SPEED)
  grid.spring[i] = 6
  grid.mode[i] = HUE_FROM_DISTANCE
  grid.hue[i] = 0
  grid.tint[i] = 1
}

function fire(grid, x, y, power) {
  const id = grid.next()
  const amplitude = 260 + 1000 * power
  const reach = 5 * UNIT * (0.6 + power)
  const far = Math.min(farthestCorner(grid, x, y), reach * Math.sqrt(amplitude / 50 - 1))
  const ring = { id, far, start: far / OUT_SPEED + 0.25 }
  for (let i = 0; i < grid.tileCount; i++) {
    const dx = grid.rx[i] + HALF - x
    const dy = grid.ry[i] + HALF - y
    const distance = Math.sqrt(dx * dx + dy * dy)
    const speed = (amplitude / (1 + (distance / reach) ** 2)) * (0.9 + 0.2 * Math.random())
    if (speed < 50 || distance > far) continue
    throwTile(grid, i, ring, dx, dy, distance, speed)
  }
}

function still(grid, x, y, power) {
  const radius = (8 + 14 * power) * UNIT
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    if (Math.floor(distance / UNIT) % 3 === 0) paintTile(grid, i, 1 - distance / radius)
  })
}

export const shockwave = {
  key: '1',
  name: 'Shockwave',
  line: 'One ring runs out from the click and throws every cell it passes outward; the cells then come home in a wave that starts at the far edges and closes on the centre.',
  colour: 'distance travelled',
  fire,
  still,
}

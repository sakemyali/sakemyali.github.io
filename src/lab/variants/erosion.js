import { UNIT } from '../engine/constants.js'
import { paintTile } from './paint.js'

const FLAT = 0.004

function terrainFor(grid) {
  if (grid.terrain && grid.terrain.tileCount === grid.tileCount) return grid.terrain
  const terrain = {
    id: grid.next(),
    tileCount: grid.tileCount,
    height: new Float32Array(grid.tileCount),
    rise: new Float32Array(grid.tileCount),
    flux: new Float32Array(grid.tileCount),
    lift: 0,
    age: 0,
    running: false,
  }
  grid.terrain = terrain
  return terrain
}

function mound(power) {
  return { radius: (4 + 7 * power) * UNIT, peak: 1.6 + 3.4 * power }
}

function raiseTerrain(terrain, dt) {
  const { height, rise } = terrain
  terrain.lift -= dt
  const rate = 1 - Math.exp(-14 * dt)
  for (let i = 0; i < terrain.tileCount; i++) if (rise[i] > height[i]) height[i] += (rise[i] - height[i]) * rate
  if (terrain.lift <= 0) rise.fill(0)
}

function slide(terrain, i, j, weight, talus, rate) {
  const { height, flux } = terrain
  const difference = height[i] - height[j]
  const over = Math.abs(difference) - talus * (weight < 1 ? Math.SQRT2 : 1)
  if (over <= 0) return
  const move = Math.sign(difference) * over * rate * weight
  flux[i] -= move
  flux[j] += move
}

function slideNeighbours(terrain, grid, row, col, talus, rate) {
  const i = row * grid.cols + col
  if (col + 1 < grid.cols) slide(terrain, i, i + 1, 1, talus, rate)
  if (row + 1 >= grid.rows) return
  slide(terrain, i, i + grid.cols, 1, talus, rate)
  if (col + 1 < grid.cols) slide(terrain, i, i + grid.cols + 1, Math.SQRT1_2, talus, rate)
  if (col > 0) slide(terrain, i, i + grid.cols - 1, Math.SQRT1_2, talus, rate)
}

function erodeOnce(terrain, grid, talus, rate) {
  const { height, flux } = terrain
  flux.fill(0)
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) slideNeighbours(terrain, grid, row, col, talus, rate)
  }
  for (let i = 0; i < terrain.tileCount; i++) height[i] += flux[i]
}

function erodeTerrain(terrain, grid, dt) {
  const talus = 0.3 * Math.exp(-terrain.age / 0.8)
  const rate = Math.min(0.16, 6 * (dt / 3))
  for (let pass = 0; pass < 3; pass++) erodeOnce(terrain, grid, talus, rate)
  if (terrain.age <= 0.5) return
  const settle = Math.exp(-(0.4 + 1.3 * (terrain.age - 0.5)) * dt)
  for (let i = 0; i < terrain.tileCount; i++) terrain.height[i] *= settle
}

function shapeTile(terrain, grid, i, value, dt) {
  const { height } = terrain
  if (value < FLAT && grid.drive[i] === 0) return
  if (grid.drive[i] === 0 || grid.tag[i] !== terrain.id) {
    if (value < FLAT) return
    grid.take(i, terrain.id)
    grid.drive[i] = 1
  }
  const col = i % grid.cols
  const left = col > 0 ? height[i - 1] : value
  const right = col + 1 < grid.cols ? height[i + 1] : value
  const offsetX = -(right - left) * 0.5 * UNIT * 1.2
  const offsetY = -value * UNIT * 0.85
  if (dt > 0) {
    grid.vx[i] = (offsetX - grid.ox[i]) / dt
    grid.vy[i] = (offsetY - grid.oy[i]) / dt
  }
  grid.ox[i] = offsetX
  grid.oy[i] = offsetY
  grid.tint[i] = 1
  grid.hue[i] = Math.min(1, value / 4)
  if (value < FLAT && terrain.lift <= 0) grid.drive[i] = 0
}

function shapeTiles(terrain, grid, dt) {
  let top = 0
  for (let i = 0; i < terrain.tileCount; i++) {
    const value = terrain.height[i]
    if (value > top) top = value
    shapeTile(terrain, grid, i, value, dt)
  }
  return top
}

function stepErosion(terrain, grid, dt) {
  if (grid.terrain !== terrain) return false
  terrain.age += dt
  if (terrain.lift > 0) raiseTerrain(terrain, dt)
  else erodeTerrain(terrain, grid, dt)
  const top = shapeTiles(terrain, grid, dt)
  if (top >= FLAT || terrain.lift > 0) return true
  terrain.height.fill(0)
  terrain.running = false
  return false
}

function fire(grid, x, y, power) {
  const terrain = terrainFor(grid)
  const { radius, peak } = mound(power)
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    const target = terrain.height[i] + peak * (1 - (distance / radius) ** 2) ** 2
    if (target > terrain.rise[i]) terrain.rise[i] = target
  })
  terrain.lift = 0.32
  terrain.age = 0
  if (terrain.running) return
  terrain.running = true
  grid.effects.push({ step: (current, dt) => stepErosion(terrain, current, dt) })
}

function still(grid, x, y, power) {
  const { radius } = mound(power)
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    const level = (1 - (distance / radius) ** 2) ** 2
    paintTile(grid, i, Math.floor(level * 5) / 5)
  })
}

export const erosion = {
  key: '6',
  name: 'Erosion',
  line: 'The blast lifts a mound of cells; then material slides downhill wherever a slope is steeper than its resting angle, a thermal erosion step, until the ground is flat again.',
  colour: 'height, like a relief map',
  fire,
  still,
}

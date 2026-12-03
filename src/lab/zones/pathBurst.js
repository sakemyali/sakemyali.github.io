import { gaussian } from '../../lib/pixel.js'
import { HALF, PITCH, UNIT } from '../engine/constants.js'

function randomWalk(steps) {
  const lateral = [0]
  for (let k = 1; k <= steps; k++) lateral.push(lateral[k - 1] + gaussian(Math.random) * 0.6)
  return lateral
}

function walks(count, steps) {
  return Array.from({ length: count }, () => randomWalk(steps))
}

function walkTile(grid, x, y, ux, uy, along, side) {
  return grid.at(Math.floor((x + (ux * along - uy * side) * UNIT) / PITCH), Math.floor((y + (uy * along + ux * side) * UNIT) / PITCH))
}

function heatRingTile(grid, i, wave, ring) {
  const dx = grid.rx[i] + HALF - wave.x
  const dy = grid.ry[i] + HALF - wave.y
  if (Math.abs(dx) > ring.outer || Math.abs(dy) > ring.outer) return
  const distance = Math.sqrt(dx * dx + dy * dy)
  if (distance < ring.inner || distance > ring.outer) return
  const falloff = Math.exp(-((distance - ring.radius) * (distance - ring.radius)) / (2 * wave.sigma * wave.sigma))
  const level = Math.min(1, ring.amplitude * falloff)
  if (level > grid.heat[i]) grid.heat[i] = level
  if (wave.touched[i] || falloff <= 0.25 || level < 0.3) return
  wave.touched[i] = 1
  if (Math.random() >= 0.45 + 0.3 * wave.charge) return
  grid.burn[i] = (0.15 + 0.85 * Math.random()) * (0.35 + 0.8 * wave.charge)
  grid.keep[i] = Math.min(level, 0.8 + 0.15 * Math.random())
}

function stepWave(wave, grid, dt) {
  wave.age += dt
  const radius = wave.age * wave.speed
  if (radius > wave.reach + 2 * wave.sigma || wave.touched.length !== grid.tileCount) return false
  const ring = {
    radius,
    amplitude: (0.7 + 0.75 * wave.charge) * Math.max(0, 1 - radius / wave.reach) ** 1.2,
    inner: Math.max(0, radius - 3 * wave.sigma),
    outer: radius + 3 * wave.sigma,
  }
  for (let i = 0; i < grid.tileCount; i++) heatRingTile(grid, i, wave, ring)
  return true
}

function startWave(grid, x, y, charge) {
  const diagonal = Math.hypot(grid.width, grid.height)
  const wave = {
    x,
    y,
    charge,
    reach: (0.2 + 0.8 * charge) * diagonal,
    speed: 1.7 * diagonal,
    sigma: 5.5 * PITCH * Math.min(1.4, 0.35 + 2.1 * charge),
    touched: new Uint8Array(grid.tileCount),
    age: 0,
  }
  grid.effects.push({ step: (current, dt) => stepWave(wave, current, dt) })
}

function stamp(grid, x, y, sigma, level) {
  grid.near(x, y, sigma * 2.6, (i, dx, dy, distance) => {
    const heat = Math.min(1, level * Math.exp(-(distance * distance) / (2 * sigma * sigma)))
    if (heat > grid.heat[i]) grid.heat[i] = heat
  })
}

function traceHead(grid, burst, head, reach) {
  for (let along = head.at; along <= reach; along += 0.3) {
    const step = Math.min(burst.steps - 1, Math.floor(along))
    const side = head.walk[step] + (head.walk[step + 1] - head.walk[step]) * (along - step)
    const i = walkTile(grid, burst.x, burst.y, head.ux, head.uy, along, side)
    if (i < 0) continue
    grid.heat[i] = 1
    grid.burn[i] = 0
  }
  head.at = reach
}

function stepWalkers(burst, grid, dt) {
  burst.time += dt
  const reach = Math.min(1, burst.time / burst.out) * burst.length
  for (const head of burst.heads) traceHead(grid, burst, head, reach)
  return burst.time < burst.out
}

function fire(grid, x, y, charge) {
  const power = 0.3 + 0.7 * charge
  startWave(grid, x, y, charge)
  stamp(grid, x, y, PITCH * (1 + 7.5 * charge), 1.4)
  const count = Math.round(22 + 26 * power)
  const length = 12 + 22 * power
  const steps = Math.ceil(length) + 1
  const heads = walks(count, steps).map((walk, index) => {
    const theta = ((index + Math.random() * 0.6) / count) * Math.PI * 2
    return { walk, ux: Math.cos(theta), uy: Math.sin(theta), at: 0 }
  })
  const burst = { x, y, heads, length, steps, out: 0.45 + 0.3 * power, time: 0 }
  grid.effects.push({ step: (current, dt) => stepWalkers(burst, current, dt) })
}

export const pathBurst = {
  key: '1',
  name: 'Path burst',
  line: 'Letting go sends banded rings of heat across the grid and fires several dozen random walks out from the point, like a Monte Carlo run fanning out, each one a trail of tiles burning hottest at its head and cooling behind it.',
  colour: 'heat, in stepped fire bands',
  fire,
}

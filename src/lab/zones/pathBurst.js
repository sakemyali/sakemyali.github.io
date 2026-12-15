import { gaussian } from '../../lib/pixel.js'
import { PITCH, UNIT } from '../engine/constants.js'
import { noise } from '../engine/grid.js'

const WALK_SPREAD = 0.6
const TRACE_STEP = 0.3

function randomWalk(steps) {
  const lateral = [0]
  for (let k = 1; k <= steps; k++) lateral.push(lateral[k - 1] + gaussian(Math.random) * WALK_SPREAD)
  return lateral
}

export function burstShape(wave) {
  const power = 0.3 + 0.7 * wave.charge
  return {
    count: Math.round(8 + 40 * wave.charge),
    length: Math.min(12 + 22 * power, wave.reach / UNIT),
    out: 0.45 + 0.3 * power,
    core: PITCH * (1 + 7.5 * wave.charge),
  }
}

function sideAt(head, along, steps) {
  const step = Math.min(steps - 1, Math.floor(along))
  return head.walk[step] + (head.walk[step + 1] - head.walk[step]) * (along - step)
}

function lightWalked(grid, burst, head, along) {
  const side = sideAt(head, along, burst.steps)
  const row = Math.floor((burst.y + (head.uy * along + head.ux * side) * UNIT) / PITCH)
  if (!burst.isOwnRow(row)) return
  const i = grid.at(Math.floor((burst.x + (head.ux * along - head.uy * side) * UNIT) / PITCH), row)
  if (i < 0) return
  grid.heat[i] = 1
  grid.burn[i] = 0
}

function traceHead(grid, burst, head, reach) {
  for (let along = head.at; along <= reach; along += TRACE_STEP) lightWalked(grid, burst, head, along)
  head.at = reach
}

function stepHeads(burst, grid, dt) {
  burst.time += dt
  const reach = Math.min(1, burst.time / burst.out) * burst.length
  for (const head of burst.heads) traceHead(grid, burst, head, reach)
  return burst.time < burst.out
}

function stampCore(grid, burst, sigma) {
  grid.near(burst.x, burst.y, sigma * 2.6, (i, dx, dy, distance) => {
    if (!burst.isOwnRow(Math.floor((burst.y + dy) / PITCH))) return
    const heat = Math.min(1, 1.4 * Math.exp(-(distance * distance) / (2 * sigma * sigma)))
    if (heat > grid.heat[i]) grid.heat[i] = heat
  })
}

function makeHeads(count, steps) {
  return Array.from({ length: count }, (_, index) => {
    const theta = ((index + Math.random() * 0.6) / count) * Math.PI * 2
    return { walk: randomWalk(steps), ux: Math.cos(theta), uy: Math.sin(theta), at: 0 }
  })
}

function spawnPaths(grid, wave, isOwnRow) {
  const shape = burstShape(wave)
  const steps = Math.ceil(shape.length) + 1
  const burst = { x: wave.x, y: wave.y, isOwnRow, heads: makeHeads(shape.count, steps), length: shape.length, steps, out: shape.out, time: 0 }
  stampCore(grid, burst, shape.core)
  grid.effects.push({ step: (current, dt) => stepHeads(burst, current, dt) })
}

export const pathBurst = {
  glow: 1,
  peak: 1,
  mark: (wave, col, row) => (noise(col * 1.3 + 0.7, row * 0.9 + 0.2) < 0.3 + 0.3 * wave.charge ? 0.8 + 0.15 * noise(col, row + 0.5) : 0),
  hold: (wave) => (0.15 + 0.85 * Math.random()) * (0.35 + 0.8 * wave.charge),
}

export const monteCarlo = { ...pathBurst, spawn: spawnPaths }

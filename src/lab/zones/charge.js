import { PITCH } from '../engine/constants.js'

const EDGE_HEAT = 0.6

function sigmaFor(charge) {
  return PITCH * (5 + 25 * charge)
}

function coreFor(charge) {
  return 3.7 * (0.45 + 0.5 * charge)
}

function spreadOf(core) {
  return Math.sqrt(2 * Math.log(core / EDGE_HEAT))
}

export function chargeRadius(charge) {
  return sigmaFor(charge) * spreadOf(coreFor(charge))
}

export function ballOfRadius(radius, charge) {
  const core = coreFor(charge)
  return { sigma: radius / spreadOf(core), core }
}

export function heatBall(grid, x, y, { sigma, core }, dt) {
  const rise = 1 - Math.exp(-10 * dt)
  grid.near(x, y, sigma * 2.6, (i, dx, dy, distance) => {
    const target = Math.min(1, core * Math.exp(-(distance * distance) / (2 * sigma * sigma)))
    if (target > grid.heat[i]) grid.heat[i] += (target - grid.heat[i]) * rise
    if (grid.burn[i] < 0.05) grid.burn[i] = 0.05
  })
}

export function chargeHeat(grid, x, y, charge, dt) {
  heatBall(grid, x, y, { sigma: sigmaFor(charge), core: coreFor(charge) }, dt)
  grid.shake = Math.max(grid.shake, 1 + 3.5 * charge)
}

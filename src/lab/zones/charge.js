import { PITCH } from '../engine/constants.js'

export function chargeHeat(grid, x, y, charge, dt) {
  const sigma = PITCH * (5 + 25 * charge)
  const core = 3.7 * (0.45 + 0.5 * charge)
  const rise = 1 - Math.exp(-10 * dt)
  grid.near(x, y, sigma * 2.6, (i, dx, dy, distance) => {
    const target = Math.min(1, core * Math.exp(-(distance * distance) / (2 * sigma * sigma)))
    if (target > grid.heat[i]) grid.heat[i] += (target - grid.heat[i]) * rise
    if (grid.burn[i] < 0.05) grid.burn[i] = 0.05
  })
  grid.shake = Math.max(grid.shake, 1 + 3.5 * charge)
}

import { forEachTileNear } from './grid.js'

export function coolingFactor(dt) {
  return 0.878 ** (dt * 60)
}

export function coolTile(grid, i, dt, cooling) {
  if (grid.heat[i] <= 0) return 0
  if (grid.burn[i] > 0) {
    grid.burn[i] -= dt
    if (grid.heat[i] < grid.keep[i]) grid.heat[i] = grid.keep[i]
    return 1
  }
  grid.heat[i] *= cooling
  if (grid.heat[i] < 0.003) grid.heat[i] = 0
  return 1
}

export function addHeat(grid, x, y, sigma, amount) {
  forEachTileNear(grid, x, y, sigma * 2.8, (i, dx, dy, distance) => {
    const falloff = Math.exp(-(distance * distance) / (2 * sigma * sigma))
    if (falloff >= 0.02) grid.heat[i] = Math.min(1, grid.heat[i] + amount * falloff)
  })
}

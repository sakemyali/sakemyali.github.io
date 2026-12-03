import { coolingFactor, coolTile } from './heat.js'

function decayShake(grid, dt) {
  if (grid.shake <= 0) return
  grid.shake = grid.reduced ? 0 : grid.shake * Math.exp(-9 * dt)
  if (grid.shake < 0.05) grid.shake = 0
}

export function stepTiles(grid, dt) {
  grid.effects = grid.effects.filter((effect) => effect.step(grid, dt))
  decayShake(grid, dt)
  const cooling = coolingFactor(dt)
  let active = 0
  for (let i = 0; i < grid.tileCount; i++) active += coolTile(grid, i, dt, cooling)
  return active + (grid.shake > 0 ? 1 : 0)
}

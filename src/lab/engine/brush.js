import { BRUSH_SIGMA, DAB_AMOUNT, PITCH } from './constants.js'
import { addHeat } from './heat.js'

export function paintBrush(engine, dt) {
  const { grid, pointer } = engine
  const x = pointer.x
  const y = pointer.y + grid.view.top
  const sigma = y > engine.heroBottom ? BRUSH_SIGMA / 2 : BRUSH_SIGMA
  const from = engine.trail || { x, y }
  const steps = Math.min(48, Math.floor(Math.hypot(x - from.x, y - from.y) / (0.8 * PITCH)))
  if (steps === 0) addHeat(grid, x, y, sigma, DAB_AMOUNT * Math.min(3, dt * 60))
  for (let step = 1; step <= steps; step++) addHeat(grid, from.x + ((x - from.x) * step) / steps, from.y + ((y - from.y) * step) / steps, sigma, DAB_AMOUNT)
  engine.trail = { x, y }
}

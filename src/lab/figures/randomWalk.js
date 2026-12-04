import { gaussian } from '../../lib/pixel.js'

export function logPricePath(cols, random, model) {
  const dt = model.years / cols
  const drift = (model.drift - 0.5 * model.volatility * model.volatility) * dt
  const shock = model.volatility * Math.sqrt(dt)
  const path = [0]
  for (let col = 1; col < cols; col++) path.push(path[col - 1] + drift + shock * gaussian(random))
  return path
}

export function widestSpread(walks) {
  let spread = 0.001
  for (const walk of walks) for (const height of walk) spread = Math.max(spread, Math.abs(height))
  return spread
}

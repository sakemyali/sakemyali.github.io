import { gaussian } from '../../lib/pixel.js'

const DRIFT = 0.06
const VOLATILITY = 0.42

export function logPricePath(cols, random) {
  const dt = 1 / cols
  const drift = (DRIFT - 0.5 * VOLATILITY * VOLATILITY) * dt
  const shock = VOLATILITY * Math.sqrt(dt)
  const path = [0]
  for (let col = 1; col < cols; col++) path.push(path[col - 1] + drift + shock * gaussian(random))
  return path
}

export function widestSpread(walks) {
  let spread = 0.001
  for (const walk of walks) for (const height of walk) spread = Math.max(spread, Math.abs(height))
  return spread
}

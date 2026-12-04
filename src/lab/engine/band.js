import { HEAT_BASE, LIT } from './constants.js'

export function fireBand(engine, i, warm) {
  const glow = warm + engine.grain[i] * 0.12
  if (warm <= 0 || glow < LIT) return 0
  const { bands } = engine.look
  return HEAT_BASE + Math.min(bands - 1, Math.floor(((glow - LIT) / (1 - LIT)) * bands))
}

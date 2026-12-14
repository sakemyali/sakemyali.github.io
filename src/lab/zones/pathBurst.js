import { noise } from '../engine/grid.js'

export const pathBurst = {
  glow: 1,
  peak: 1,
  mark: (wave, col, row) => (noise(col * 1.3 + 0.7, row * 0.9 + 0.2) < 0.3 + 0.3 * wave.charge ? 0.8 + 0.15 * noise(col, row + 0.5) : 0),
  hold: (wave) => (0.15 + 0.85 * Math.random()) * (0.35 + 0.8 * wave.charge),
}

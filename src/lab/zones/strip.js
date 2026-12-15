import { noise } from '../engine/grid.js'

export const strip = {
  glow: 0.5,
  peak: 0.75,
  mark: (wave, col, row) => ((col + row) % 2 === 0 ? 0.46 : 0),
  hold: (wave, col, row) => 0.06 + 0.14 * noise(col, row),
}

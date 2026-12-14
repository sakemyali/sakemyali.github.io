import { HOT, raggedHold } from './schedule.js'

export const flood = {
  glow: 1,
  peak: 1,
  mark: () => HOT,
  hold: (wave) => raggedHold(wave.charge),
}

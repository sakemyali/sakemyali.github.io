export const HOT = 0.65

export function raggedHold(charge) {
  return 0.5 + 0.8 * charge + 1.4 * Math.random()
}

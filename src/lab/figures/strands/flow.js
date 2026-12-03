import { seeded } from '../../../lib/pixel.js'

const PASS_SECONDS = 12
const PARTICLES_PER_COLUMN = 4.5
const RUNGS_PER_COLUMN = 0.3

function particle(random, index, count) {
  return {
    base: (index + random()) / count,
    spreadRow: random() * 2 - 1,
    spreadCol: random() * 2 - 1,
    keep: random(),
    pick: random(),
    thin: random(),
    back: random(),
    turn: random() * Math.PI * 2,
  }
}

export function createParticles(cols, seed) {
  const random = seeded(seed)
  const count = Math.round(cols * PARTICLES_PER_COLUMN)
  return Array.from({ length: count }, (_, index) => particle(random, index, count))
}

export function createRungs(cols) {
  const count = Math.max(4, Math.round(cols * RUNGS_PER_COLUMN))
  return Array.from({ length: count }, (_, index) => index / count)
}

export function flowOffset(seconds) {
  return seconds / PASS_SECONDS
}

export function flowedPosition(base, offset) {
  return (base + offset) % 1
}

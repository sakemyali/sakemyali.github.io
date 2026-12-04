import { BEAD, mirroredCol, runsOf } from './beads.js'
import { SPRITE_WIDTH } from './sprites.js'

const VANISH_SECONDS = 0.14
const DENSITY = { from: 0.45, to: 0.12 }
const SPREAD = { from: 1, to: 6 }

function between(range, progress) {
  return range.from + (range.to - range.from) * progress
}

function jitter(spread) {
  return Math.round((Math.random() * 2 - 1) * spread) * BEAD
}

function scatterRun(engine, ghost, run, density, spread) {
  const start = mirroredCol(run.col, run.length, SPRITE_WIDTH, ghost.mirrored)
  for (let col = start; col < start + run.length; col++) {
    if (Math.random() >= density) continue
    engine.beads.particles.push({ x: ghost.x + col * BEAD + jitter(spread), y: ghost.y + run.row * BEAD + jitter(spread), tone: run.tone })
  }
}

export function scatterSprite(engine, sprite, progress) {
  const density = between(DENSITY, progress)
  const spread = between(SPREAD, progress)
  for (const run of runsOf(sprite.tones, SPRITE_WIDTH)) scatterRun(engine, sprite, run, density, spread)
}

function stepVanish(engine, ghost, dt) {
  ghost.age += dt
  if (ghost.age >= VANISH_SECONDS) return false
  scatterSprite(engine, ghost, ghost.start + (1 - ghost.start) * ghost.age / VANISH_SECONDS)
  return true
}

export function startVanish(engine, sprite, start) {
  const ghost = { ...sprite, age: 0, start }
  engine.idleEffects.push({ step: (current, dt) => stepVanish(current, ghost, dt) })
}

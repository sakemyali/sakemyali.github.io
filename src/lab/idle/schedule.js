import { zoneAt } from '../engine/zone.js'
import { snap } from './beads.js'
import { clearGlows, fadeGlows, paintGlows } from './glow.js'
import { planWalk, stepWalk } from './place.js'
import { SPRITE_WIDTH, spriteFor } from './sprites.js'
import { recoilOf, startThrow, stepThrow } from './throw.js'
import { scatterSprite, startVanish } from './vanish.js'

export const IDLE_MS = 4000
const APPEAR_SECONDS = 0.35
const CALM_ZONE = 'contact'
const THROWS = 3
const LEAVE_AFTER = 1

function isPointerFree(engine) {
  const { grid, pointer } = engine
  return !grid.reduced && pointer.inside && !pointer.skipped
}

function isDue(engine, now) {
  const { pointer } = engine
  return isPointerFree(engine) && pointer.activeAt !== engine.spentAt && now - pointer.activeAt >= IDLE_MS
}

function isCalm(pointer) {
  return zoneAt(document.elementFromPoint(pointer.x, pointer.y), pointer.y) === CALM_ZONE
}

function enter(engine, now) {
  engine.fighter = isCalm(engine.pointer) ? null : planWalk(engine, now)
  if (!engine.fighter) engine.spentAt = engine.pointer.activeAt
}

function isInterrupted(engine, fighter) {
  return engine.pointer.activeAt > fighter.startedAt || !isPointerFree(engine)
}

function isSpent(fighter) {
  return fighter.throws >= THROWS && fighter.phase === 'guard' && fighter.phaseTime >= LEAVE_AFTER
}

function spriteOf(fighter) {
  return { tones: spriteFor(fighter), width: SPRITE_WIDTH, x: snap(fighter.x + recoilOf(fighter)), y: fighter.y, mirrored: fighter.facing < 0 }
}

function scatterProgress(fighter) {
  return fighter.phase === 'appear' ? Math.max(0, 1 - fighter.phaseTime / APPEAR_SECONDS) : 0
}

function stepAppear(engine, fighter, dt) {
  fighter.phaseTime += dt
  const sprite = spriteOf(fighter)
  const progress = scatterProgress(fighter)
  if (progress > 0) return scatterSprite(engine, sprite, progress)
  engine.beads.sprites.push(sprite)
  fighter.phase = 'walk'
  fighter.phaseTime = 0
}

function advance(engine, fighter, dt) {
  if (fighter.phase === 'appear') return stepAppear(engine, fighter, dt)
  if (fighter.phase === 'walk') {
    if (stepWalk(fighter, dt)) startThrow(engine, fighter)
  } else stepThrow(engine, fighter, dt)
  engine.beads.sprites.push(spriteOf(fighter))
}

function leave(engine, fighter) {
  clearGlows(engine)
  engine.idleEffects = []
  if (!engine.grid.reduced) startVanish(engine, spriteOf(fighter), scatterProgress(fighter))
  engine.fighter = null
}

function stepFighter(engine, fighter, dt) {
  if (isSpent(fighter)) engine.spentAt = engine.pointer.activeAt
  if (isInterrupted(engine, fighter) || isSpent(fighter)) {
    leave(engine, fighter)
    return
  }
  advance(engine, fighter, dt)
}

function resetBeads(engine) {
  engine.beads.sprites.length = 0
  engine.beads.particles.length = 0
}

function stepEffects(engine, dt) {
  const running = engine.idleEffects
  engine.idleEffects = []
  const kept = running.filter((effect) => effect.step(engine, dt))
  engine.idleEffects = [...kept, ...engine.idleEffects]
}

function isBusy(engine) {
  return Boolean(engine.fighter) || engine.idleEffects.length > 0 || engine.glows.length > 0
}

function showGlows(engine, dt) {
  paintGlows(engine)
  fadeGlows(engine, dt)
}

export function stepIdle(engine, now, dt) {
  if (!engine.fighter && isDue(engine, now)) enter(engine, now)
  const wasBusy = engine.idleBusy
  engine.idleBusy = isBusy(engine)
  if (!engine.idleBusy && !wasBusy) return false
  resetBeads(engine)
  if (engine.fighter) stepFighter(engine, engine.fighter, dt)
  stepEffects(engine, dt)
  showGlows(engine, dt)
  engine.dirty = true
  return isBusy(engine)
}

import { zoneAt } from '../engine/zone.js'
import { planRun, stepRun } from './runIn.js'
import { spriteFor } from './sprites.js'
import { stampSprite } from './stamp.js'
import { startThrow, stepThrow } from './throw.js'
import { startVanish, stepVanish } from './vanish.js'

export const IDLE_MS = 1500
const CALM_ZONE = 'contact'
const THROWS = 3

function isPointerFree(engine) {
  const { grid, pointer } = engine
  return !grid.reduced && pointer.inside && !pointer.skipped && !pointer.held && !engine.press
}

function shouldEnter(engine, now) {
  const { pointer } = engine
  if (!isPointerFree(engine) || pointer.activeAt === engine.spentAt || now - pointer.activeAt < IDLE_MS) return false
  return zoneAt(document.elementFromPoint(pointer.x, pointer.y), pointer.y) !== CALM_ZONE
}

function isInterrupted(engine, fighter) {
  return engine.pointer.activeAt > fighter.startedAt || !isPointerFree(engine)
}

function advance(engine, fighter, dt) {
  if (fighter.phase !== 'run') {
    stepThrow(engine, fighter, dt)
    return
  }
  fighter.phaseTime += dt
  if (stepRun(fighter, dt)) startThrow(engine, fighter)
}

function isSpent(fighter) {
  return fighter.throws >= THROWS && fighter.phase === 'guard'
}

function stepVisible(engine, fighter, dt) {
  if (isSpent(fighter)) engine.spentAt = engine.pointer.activeAt
  if (isInterrupted(engine, fighter) || isSpent(fighter)) {
    startVanish(fighter)
    return stepVanish(engine, fighter)
  }
  advance(engine, fighter, dt)
  fighter.sprite = spriteFor(fighter)
  stampSprite(engine, fighter.sprite, fighter)
  return true
}

function stepFighter(engine, fighter, dt) {
  if (fighter.phase === 'vanish') return stepVanish(engine, fighter)
  return stepVisible(engine, fighter, dt)
}

export function stepIdle(engine, now, dt) {
  if (!engine.fighter && shouldEnter(engine, now)) engine.fighter = planRun(engine.grid, engine.pointer, now)
  if (!engine.fighter) return false
  if (stepFighter(engine, engine.fighter, dt)) return true
  engine.fighter = null
  return false
}

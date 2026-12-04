import { PITCH } from '../engine/constants.js'
import { chargeHeat } from '../zones/charge.js'
import { launchBall } from './ball.js'
import { addGlow } from './glow.js'
import { AUTO_CHARGE } from './levels.js'
import { chargePoint, pointerPoint } from './place.js'

const PHASES = {
  windup: { seconds: 0.65, next: 'throw' },
  throw: { seconds: 0.3, next: 'recover' },
  recover: { seconds: 0.4, next: 'guard' },
  guard: { seconds: 2.4, next: 'windup' },
}
const RELEASE_SHAKE = 2.5
const CHARGE_SIGMA = 0.7 * PITCH
const CHARGE_GROWTH = 1.3 * PITCH
const SINGLE_FRAME = 1000

function enterPhase(engine, fighter, phase) {
  fighter.phase = phase
  fighter.phaseTime = 0
  if (phase !== 'throw') return
  fighter.throws++
  engine.grid.shake = Math.max(engine.grid.shake, RELEASE_SHAKE)
  launchBall(engine, fighter)
}

function gatherCharge(engine, fighter, dt) {
  const progress = fighter.phaseTime / PHASES.windup.seconds
  addGlow(engine, chargePoint(fighter), CHARGE_SIGMA + CHARGE_GROWTH * progress, 0.5 + 0.5 * progress, SINGLE_FRAME)
  if (engine.press) return
  const pointer = pointerPoint(engine)
  chargeHeat(engine.grid, pointer.x, pointer.y, AUTO_CHARGE * progress, dt)
}

export function recoilOf(fighter) {
  if (fighter.phase !== 'throw') return 0
  return -fighter.facing * PITCH * Math.sin((Math.PI * fighter.phaseTime) / PHASES.throw.seconds)
}

export function startThrow(engine, fighter) {
  enterPhase(engine, fighter, 'windup')
}

export function stepThrow(engine, fighter, dt) {
  fighter.phaseTime += dt
  if (fighter.phase === 'windup') gatherCharge(engine, fighter, dt)
  if (fighter.phaseTime >= PHASES[fighter.phase].seconds) enterPhase(engine, fighter, PHASES[fighter.phase].next)
}

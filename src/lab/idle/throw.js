import { PITCH } from '../engine/constants.js'
import { launchBall } from './ball.js'
import { PALM_ROW, SPRITE_WIDTH } from './sprites.js'

const PHASES = {
  windup: { seconds: 0.45, next: 'throw' },
  throw: { seconds: 0.3, next: 'recover' },
  recover: { seconds: 0.35, next: 'guard' },
  guard: { seconds: 2.8, next: 'windup' },
}

function palmPoint(fighter) {
  const left = Math.round(fighter.left)
  const x = fighter.facing > 0 ? (left + SPRITE_WIDTH) * PITCH : left * PITCH
  return { x, y: (fighter.top + PALM_ROW + 1) * PITCH }
}

function enterPhase(engine, fighter, phase) {
  fighter.phase = phase
  fighter.phaseTime = 0
  if (phase !== 'throw') return
  fighter.throws++
  const { grid, pointer } = engine
  launchBall(grid, palmPoint(fighter), { x: pointer.x, y: pointer.y + grid.view.top })
}

export function startThrow(engine, fighter) {
  enterPhase(engine, fighter, 'windup')
}

export function stepThrow(engine, fighter, dt) {
  fighter.phaseTime += dt
  const phase = PHASES[fighter.phase]
  if (fighter.phaseTime >= phase.seconds) enterPhase(engine, fighter, phase.next)
}

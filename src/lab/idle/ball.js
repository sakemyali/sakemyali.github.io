import { PITCH } from '../engine/constants.js'
import { chargeAt } from '../engine/press.js'
import { chargeRadius } from '../zones/charge.js'
import { BEAD, snap } from './beads.js'
import { startClash } from './clash.js'
import { addGlow } from './glow.js'
import { AUTO_CHARGE } from './levels.js'
import { palmPoint, pointerPoint } from './place.js'
import { TARGET_RADIUS, heatTarget } from './target.js'
import { BALL_HEIGHT, BALL_SPRITES, BALL_WIDTH } from './sprites.js'

const BALL_SPEED = 420
const FLICKER_RATE = 14
const TRAIL_SIGMA = 0.9 * PITCH
const TRAIL_LEVEL = 0.8
const TRAIL_FADE = 2.6

function chargeNow(engine) {
  return engine.press ? chargeAt(engine, performance.now()) : AUTO_CHARGE
}

function headAt(ball, along) {
  return { x: ball.from.x + ball.unitX * along, y: ball.from.y + ball.unitY * along }
}

export function meetingDistance(length, radius) {
  return Math.max(0, length - radius)
}

function showBall(engine, ball, head) {
  const tones = BALL_SPRITES[Math.floor(ball.age * FLICKER_RATE) % BALL_SPRITES.length]
  const x = ball.facing > 0 ? head.x - BALL_WIDTH * BEAD : head.x
  engine.beads.sprites.push({ tones, width: BALL_WIDTH, x: snap(x), y: snap(head.y - (BALL_HEIGHT * BEAD) / 2), mirrored: ball.facing < 0 })
  addGlow(engine, { x: head.x - ball.facing * BALL_WIDTH * BEAD * 0.6, y: head.y }, TRAIL_SIGMA, TRAIL_LEVEL, TRAIL_FADE)
}

function stepBall(engine, ball, dt) {
  const charge = chargeNow(engine)
  if (!engine.press) heatTarget(engine.grid, ball.to, 1, dt)
  ball.age += dt
  ball.travelled += BALL_SPEED * dt
  const meeting = meetingDistance(ball.length, engine.press ? chargeRadius(charge) : TARGET_RADIUS)
  if (ball.travelled >= meeting) {
    startClash(engine, { point: headAt(ball, meeting), target: ball.to, facing: ball.facing, charge })
    return false
  }
  showBall(engine, ball, headAt(ball, ball.travelled))
  return true
}

export function launchBall(engine, fighter) {
  const from = palmPoint(fighter)
  const to = pointerPoint(engine)
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const ball = { from, to, length, facing: fighter.facing, unitX: (to.x - from.x) / length, unitY: (to.y - from.y) / length, travelled: 0, age: 0 }
  engine.idleEffects.push({ step: (current, dt) => stepBall(current, ball, dt) })
}

import { screenX, screenY } from '../engine/projection.js'
import { BEAD, mirroredCol, runsOf } from './beads.js'
import { FIGHTER_COLOURS } from './palette.js'

function addRect(context, projection, x, y, beads) {
  const left = screenX(projection, x)
  const top = screenY(projection, y)
  context.rect(left, top, screenX(projection, x + beads * BEAD) - left, screenY(projection, y + BEAD) - top)
}

function addSprite(context, projection, sprite, tone) {
  for (const run of runsOf(sprite.tones, sprite.width)) {
    if (run.tone !== tone) continue
    const col = mirroredCol(run.col, run.length, sprite.width, sprite.mirrored)
    addRect(context, projection, sprite.x + col * BEAD, sprite.y + run.row * BEAD, run.length)
  }
}

function addParticles(context, projection, particles, tone) {
  for (const particle of particles) if (particle.tone === tone) addRect(context, projection, particle.x, particle.y, 1)
}

export function paintBeads(engine, projection) {
  const { sprites, particles } = engine.beads
  if (!sprites.length && !particles.length) return
  const { context } = engine
  for (let tone = 1; tone <= FIGHTER_COLOURS.length; tone++) {
    context.fillStyle = FIGHTER_COLOURS[tone - 1]
    context.beginPath()
    for (const sprite of sprites) addSprite(context, projection, sprite, tone)
    addParticles(context, projection, particles, tone)
    context.fill()
  }
}

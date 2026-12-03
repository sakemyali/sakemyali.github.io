import { clearOverlay, stampTile } from './stamp.js'
import { SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js'

const AFTERIMAGE_TONE = 2
const AFTERIMAGES = [
  { density: 0.45, spread: 1 },
  { density: 0.2, spread: 3 },
]

function jitter(spread) {
  return Math.round((Math.random() * 2 - 1) * spread)
}

function stampAfterimage(engine, fighter, afterimage) {
  const left = Math.round(fighter.left)
  clearOverlay(engine)
  for (let row = 0; row < SPRITE_HEIGHT; row++) {
    for (let col = 0; col < SPRITE_WIDTH; col++) {
      if (!fighter.sprite[row * SPRITE_WIDTH + col] || Math.random() >= afterimage.density) continue
      stampTile(engine, left + col + jitter(afterimage.spread), fighter.top + row + jitter(afterimage.spread), AFTERIMAGE_TONE)
    }
  }
}

export function startVanish(fighter) {
  fighter.phase = 'vanish'
  fighter.afterimage = 0
}

export function stepVanish(engine, fighter) {
  if (fighter.afterimage >= AFTERIMAGES.length) {
    clearOverlay(engine)
    return false
  }
  stampAfterimage(engine, fighter, AFTERIMAGES[fighter.afterimage])
  fighter.afterimage++
  return true
}

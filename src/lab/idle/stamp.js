import { tileAt } from '../engine/grid.js'
import { SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites.js'

export function clearOverlay(engine) {
  engine.overlay.fill(0)
  engine.dirty = true
}

function mirroredCol(col, facing) {
  return facing > 0 ? col : SPRITE_WIDTH - 1 - col
}

export function stampTile(engine, col, row, tone) {
  const i = tileAt(engine.grid, col, row)
  if (i >= 0) engine.overlay[i] = tone
}

function isStamped(fighter, sprite, left) {
  return fighter.stamped !== null && fighter.stamped.sprite === sprite && fighter.stamped.left === left
}

export function stampSprite(engine, sprite, fighter) {
  const left = Math.round(fighter.left)
  if (isStamped(fighter, sprite, left)) return
  fighter.stamped = { sprite, left }
  clearOverlay(engine)
  for (let row = 0; row < SPRITE_HEIGHT; row++) {
    for (let col = 0; col < SPRITE_WIDTH; col++) {
      const tone = sprite[row * SPRITE_WIDTH + col]
      if (tone) stampTile(engine, left + mirroredCol(col, fighter.facing), fighter.top + row, tone)
    }
  }
}

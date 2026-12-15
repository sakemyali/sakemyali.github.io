import { CHESS } from '../colours.js'
import pieces from './pieces.json'

export const PIECE_WIDTH = 28

function parse(lines, toneOf) {
  const tones = new Uint8Array(PIECE_WIDTH * lines.length)
  lines.forEach((line, row) => {
    for (let col = 0; col < PIECE_WIDTH; col++) tones[row * PIECE_WIDTH + col] = toneOf[line[col]] || 0
  })
  return { tones, width: PIECE_WIDTH, rows: lines.length }
}

const PIECE_TONES = { k: CHESS.ink, w: CHESS.white }

export const KNIGHT = parse(pieces.knight, PIECE_TONES)
export const QUEEN = parse(pieces.queen, PIECE_TONES)

function fireball(width, rows) {
  const tones = new Uint8Array(width * rows)
  const [, , red, orange, yellow] = CHESS.fire
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < width; col++) {
      const reach = Math.hypot((col + 0.5) / (width / 2) - 1, (row + 0.5) / (rows / 2) - 1)
      if (reach <= 1) tones[row * width + col] = reach < 0.45 ? yellow : reach < 0.78 ? orange : red
    }
  }
  return { tones, width, rows }
}

export const BALL = fireball(9, 9)
export const SQUASHED = fireball(13, 5)
export const STRETCHED = fireball(7, 11)

export function recoloured(piece, toneFor) {
  return { ...piece, tones: piece.tones.map((tone, index) => (tone ? toneFor(tone, Math.floor(index / piece.width)) : 0)) }
}

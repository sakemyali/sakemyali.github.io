import { LIT, PITCH } from '../../engine/constants.js'
import { CHESS } from '../colours.js'

export const SQUARE_TILES = 10
export const SQUARE = SQUARE_TILES * PITCH
export const BOARD_COLS = 3
export const BOARD_ROWS = 2
const GAP_TILES = 3
const EDGE_TILES = 1
const WIDE = BOARD_COLS * SQUARE_TILES
const TALL = BOARD_ROWS * SQUARE_TILES

function fitsAcross(view, col) {
  return col >= EDGE_TILES && (col + WIDE + EDGE_TILES) * PITCH <= view.width
}

function boardCol(view, pointer) {
  const col = Math.floor(pointer.x / PITCH)
  const right = col + 1 + GAP_TILES
  const left = col - GAP_TILES - WIDE
  const sides = view.width - pointer.x >= pointer.x ? [right, left] : [left, right]
  const side = sides.find((candidate) => fitsAcross(view, candidate))
  return side === undefined ? null : side
}

function boardRow(view, pointer) {
  const highest = Math.ceil(view.top / PITCH) + EDGE_TILES
  const lowest = Math.floor((view.top + view.height) / PITCH) - TALL - EDGE_TILES
  if (lowest < highest) return null
  return Math.max(highest, Math.min(lowest, Math.round((view.top + pointer.y) / PITCH) - TALL / 2))
}

export function placeBoard(view, pointer) {
  const col = boardCol(view, pointer)
  const row = boardRow(view, pointer)
  if (col === null || row === null) return null
  return { col, row, left: col * PITCH, top: row * PITCH, width: WIDE * PITCH, height: TALL * PITCH }
}

export function isLightSquare(across, down) {
  return (across + down) % 2 === 0
}

function paintSquare(engine, board, across, down, level) {
  const { grid, overlay, reveal, idleHeat } = engine
  for (let row = 0; row < SQUARE_TILES; row++) {
    for (let col = 0; col < SQUARE_TILES; col++) {
      const i = grid.at(board.col + across * SQUARE_TILES + col, board.row + down * SQUARE_TILES + row)
      if (i >= 0 && reveal[i] < level && grid.heat[i] + (idleHeat ? idleHeat[i] : 0) < LIT) overlay[i] = CHESS.board
    }
  }
}

export function paintBoard(engine, board, level) {
  if (level <= 0) return
  for (let down = 0; down < BOARD_ROWS; down++) {
    for (let across = 0; across < BOARD_COLS; across++) if (isLightSquare(across, down)) paintSquare(engine, board, across, down, level)
  }
}

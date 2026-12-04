import { PITCH } from '../../engine/constants.js'
import { zoneAt } from '../../engine/zone.js'
import { BEAD, snap } from '../beads.js'
import { CHESS } from '../colours.js'
import { scatterSprite, startVanish } from '../vanish.js'
import { BALL, KNIGHT, QUEEN, SQUASHED, STRETCHED, recoloured } from './art.js'
import { endBlast, startBlast, stepBlast } from './blast.js'
import { BOARD_ROWS, SQUARE, placeBoard } from './board.js'
import { ballAt, jumpAt, stageAt } from './timeline.js'

const BOARD_IN_SECONDS = 0.12
const TRAIL_EVERY = 0.06
const TRAIL_SECONDS = 0.35
const HEAT_ROWS = 4
const EMBERS = 2
const DUST_SECONDS = 0.5
const DUST_BEADS = [-5, -2, 3]
const CAPTURE_CHARGE = 0.1
const BLAST_DELAY = 0.12
const CRUMBLE_SECONDS = 0.2
const CHIP_SECONDS = 0.55
const CHIP_GRAVITY = 520
const ASH_SHARE = 0.6
const CROWN_CHIPS = [{ col: 1.5, row: 4.5 }, { col: 7.5, row: 1.5 }, { col: 13.5, row: 0.5 }, { col: 19.5, row: 1.5 }, { col: 25.5, row: 4.5 }]
const CROWN_SECONDS = 0.85
const CROWN_GRAVITY = 260
const RING = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
const SHAPES = { round: BALL, squashed: SQUASHED, stretched: STRETCHED }
const KNIGHT_START = { across: 0, down: 1 }
const QUEEN_SQUARE = { across: 2, down: 0 }

function floorOf(board, down) {
  return board.top + (down + 1) * SQUARE - PITCH
}

function pieceAt(board, piece, across, down) {
  return { tones: piece.tones, width: piece.width, x: snap(board.left + across * SQUARE + (SQUARE - piece.width * BEAD) / 2), y: snap(floorOf(board, down) - piece.rows * BEAD), mirrored: false }
}

function show(engine, chess, sprite) {
  engine.beads.sprites.push(sprite)
  chess.shown.push(sprite)
}

function bead(engine, x, y, tone) {
  engine.beads.particles.push({ x: snap(x), y: snap(y), tone })
}

function showTrail(engine, chess, centre, dt) {
  chess.trailClock += dt
  if (chess.trailClock >= TRAIL_EVERY) {
    chess.trailClock = 0
    chess.trail.push({ ...centre, age: 0 })
  }
  for (const spot of chess.trail) spot.age += dt
  chess.trail = chess.trail.filter((spot) => spot.age < TRAIL_SECONDS)
  for (const spot of chess.trail) if (spot.age > TRAIL_EVERY) bead(engine, spot.x, spot.y, CHESS.ash[2])
}

function showBall(engine, chess, time, dt) {
  const { board } = chess
  const ball = ballAt(time)
  const art = SHAPES[ball.shape]
  const x = board.left + ball.across * SQUARE
  const bottom = floorOf(board, BOARD_ROWS - 1) - ball.lift * SQUARE
  show(engine, chess, { tones: art.tones, width: art.width, x: snap(x - (art.width * BEAD) / 2), y: snap(bottom - art.rows * BEAD), mirrored: false })
  showTrail(engine, chess, { x, y: bottom - (art.rows * BEAD) / 2 }, dt)
}

function risingKnight(progress) {
  const front = (KNIGHT.rows + HEAT_ROWS) * (1 - (1 - progress) ** 2)
  const shown = Math.min(KNIGHT.rows, Math.floor(front))
  const fire = [...CHESS.fire].reverse()
  const piece = recoloured(KNIGHT, (tone, row) => {
    if (row >= shown) return 0
    const age = front - row
    return age >= HEAT_ROWS ? tone : fire[Math.floor((age / HEAT_ROWS) * fire.length)]
  })
  return { piece, sunk: KNIGHT.rows - shown }
}

function showUnfold(engine, chess, progress) {
  const { board } = chess
  const { piece, sunk } = risingKnight(progress)
  const sprite = pieceAt(board, piece, KNIGHT_START.across, KNIGHT_START.down)
  show(engine, chess, { ...sprite, y: sprite.y + sunk * BEAD })
  const floor = floorOf(board, KNIGHT_START.down)
  for (let k = 0; k < EMBERS; k++) {
    const side = Math.random() < 0.5 ? -1 : 1
    bead(engine, sprite.x + (KNIGHT.width * BEAD) / 2 + side * (10 + Math.random() * 6) * BEAD, floor - Math.random() * 8 * BEAD, CHESS.fire[2 + Math.floor(Math.random() * 3)])
  }
}

function showKnight(engine, chess, across, down) {
  show(engine, chess, pieceAt(chess.board, KNIGHT, across, down))
}

function showQueen(engine, chess) {
  show(engine, chess, pieceAt(chess.board, QUEEN, QUEEN_SQUARE.across, QUEEN_SQUARE.down))
}

function showDust(engine, chess, time) {
  const floor = floorOf(chess.board, KNIGHT_START.down)
  const middle = chess.board.left + (KNIGHT_START.across + 0.5) * SQUARE
  for (const dx of DUST_BEADS) bead(engine, middle + dx * BEAD * (1 + 2 * time), floor - BEAD - Math.abs(dx) * time * 6, CHESS.ash[2])
}

function showJump(engine, chess, { progress, time }) {
  const jump = jumpAt(progress)
  showKnight(engine, chess, KNIGHT_START.across + jump.across, KNIGHT_START.down - jump.up)
  showQueen(engine, chess)
  if (time < DUST_SECONDS) showDust(engine, chess, time)
}

function beadsOf(sprite) {
  const spots = new Set()
  sprite.tones.forEach((tone, index) => {
    if (tone) spots.add(`${sprite.x + (index % sprite.width) * BEAD},${sprite.y + Math.floor(index / sprite.width) * BEAD}`)
  })
  return spots
}

function chipsOf(sprite, centre) {
  const chips = []
  sprite.tones.forEach((tone, index) => {
    if (!tone) return
    const row = Math.floor(index / sprite.width)
    const x = sprite.x + (index % sprite.width) * BEAD
    const y = sprite.y + row * BEAD
    const away = (x - centre.x) / (sprite.width * BEAD)
    chips.push({ x, y, tone, delay: (row / QUEEN.rows) * CRUMBLE_SECONDS, vx: away * 220 + (Math.random() - 0.5) * 80, vy: -(80 + Math.random() * 160) })
  })
  return chips
}

function pointerZone(engine) {
  const { pointer } = engine
  return zoneAt(document.elementFromPoint(pointer.x, pointer.y), pointer.y)
}

function queenSprite(chess) {
  return pieceAt(chess.board, QUEEN, QUEEN_SQUARE.across, QUEEN_SQUARE.down)
}

function centreOf(sprite, piece) {
  return { x: sprite.x + (piece.width * BEAD) / 2, y: sprite.y + (piece.rows * BEAD) / 2 }
}

function crownChips(queen) {
  return CROWN_CHIPS.map(({ col, row }) => ({ x: queen.x + col * BEAD, y: queen.y + row * BEAD, vx: ((col - QUEEN.width / 2) / QUEEN.width) * 120, vy: -(150 + Math.random() * 50) }))
}

function capture(chess) {
  const queen = queenSprite(chess)
  chess.chips = chipsOf(queen, centreOf(queen, QUEEN))
  chess.crown = crownChips(queen)
  chess.covered = beadsOf(pieceAt(chess.board, KNIGHT, QUEEN_SQUARE.across, QUEEN_SQUARE.down))
  chess.captured = true
}

function edgeRoom(grid, board) {
  return Math.min(board.left, grid.width - board.left - board.width, board.top - grid.view.top, grid.view.top + grid.height - board.top - board.height)
}

function explode(engine, chess) {
  chess.blast = startBlast(engine, centreOf(queenSprite(chess), QUEEN), pointerZone(engine), CAPTURE_CHARGE, edgeRoom(engine.grid, chess.board))
  chess.exploded = true
}

function chipAt(chip, time) {
  const flight = time - chip.delay
  if (flight <= 0) return chip
  if (flight >= CHIP_SECONDS) return null
  return { x: chip.x + chip.vx * flight, y: chip.y + chip.vy * flight + (CHIP_GRAVITY * flight * flight) / 2 }
}

function uncovered(chess, x, y) {
  return !chess.covered.has(`${snap(x)},${snap(y)}`)
}

function showChips(engine, chess, time) {
  for (const chip of chess.chips) {
    const spot = chipAt(chip, time)
    if (spot && uncovered(chess, spot.x, spot.y)) bead(engine, spot.x, spot.y, chip.tone)
  }
}

function showCrown(engine, chess, time) {
  if (time >= CROWN_SECONDS) return
  for (const chip of chess.crown) {
    const x = snap(chip.x + chip.vx * time)
    const y = snap(chip.y + chip.vy * time + (CROWN_GRAVITY * time * time) / 2)
    if (uncovered(chess, x, y)) bead(engine, x, y, CHESS.white)
    for (const [dx, dy] of RING) if (uncovered(chess, x + dx * BEAD, y + dy * BEAD)) bead(engine, x + dx * BEAD, y + dy * BEAD, CHESS.ink)
  }
}

function showCapture(engine, chess, time, dt) {
  if (!chess.captured) capture(chess)
  if (!chess.exploded && time >= BLAST_DELAY) explode(engine, chess)
  if (chess.blast) stepBlast(engine, chess.blast, dt)
  showKnight(engine, chess, QUEEN_SQUARE.across, QUEEN_SQUARE.down)
  showChips(engine, chess, time)
  showCrown(engine, chess, time)
}

function dropBlast(engine, chess) {
  if (chess.blast) endBlast(engine, chess.blast)
  chess.blast = null
}

const FADE = [...CHESS.ash, CHESS.board]

function ashFor(progress) {
  const ash = FADE[Math.min(FADE.length - 1, Math.floor((progress / ASH_SHARE) * FADE.length))]
  return recoloured(KNIGHT, (tone) => (tone === CHESS.ink ? ash : tone))
}

function showCool(engine, chess, progress) {
  dropBlast(engine, chess)
  const sprite = pieceAt(chess.board, ashFor(progress), QUEEN_SQUARE.across, QUEEN_SQUARE.down)
  if (progress < ASH_SHARE) show(engine, chess, sprite)
  else scatterSprite(engine, sprite, (progress - ASH_SHARE) / (1 - ASH_SHARE))
}

const STAGE_SHOWS = {
  bounce: (engine, chess, stage, dt) => showBall(engine, chess, stage.time, dt),
  unfold: (engine, chess, stage) => showUnfold(engine, chess, stage.progress),
  rest: (engine, chess) => showKnight(engine, chess, KNIGHT_START.across, KNIGHT_START.down),
  queen: (engine, chess, stage) => {
    showKnight(engine, chess, KNIGHT_START.across, KNIGHT_START.down)
    scatterSprite(engine, queenSprite(chess), 1 - stage.progress)
  },
  wait: (engine, chess) => {
    showKnight(engine, chess, KNIGHT_START.across, KNIGHT_START.down)
    showQueen(engine, chess)
  },
  jump: (engine, chess, stage) => showJump(engine, chess, stage),
  capture: (engine, chess, stage, dt) => showCapture(engine, chess, stage.time, dt),
  cool: (engine, chess, stage) => showCool(engine, chess, stage.progress),
}

export function boardLevel(stage) {
  if (stage.name === 'bounce') return Math.min(1, stage.time / BOARD_IN_SECONDS)
  if (stage.name === 'cool') return 1 - stage.progress
  return 1
}

export function planChess(engine, now) {
  const { grid, pointer } = engine
  const board = placeBoard({ width: grid.width, height: grid.height, top: grid.view.top }, pointer)
  return board && { board, startedAt: now, time: 0, level: 0, shown: [], trail: [], trailClock: 0, chips: [], crown: [], captured: false, exploded: false, blast: null }
}

export function stepChess(engine, chess, dt) {
  chess.time += dt
  const stage = stageAt(chess.time)
  chess.shown = []
  if (!stage) {
    chess.level = 0
    dropBlast(engine, chess)
    return false
  }
  chess.stage = stage.name
  chess.level = boardLevel(stage)
  STAGE_SHOWS[stage.name](engine, chess, stage, dt)
  return true
}

export function leaveChess(engine, chess) {
  dropBlast(engine, chess)
  if (!engine.grid.reduced) for (const sprite of chess.shown) startVanish(engine, sprite, 0)
}

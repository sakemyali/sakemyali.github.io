import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { LIT, PITCH } from '../../src/lab/engine/constants.js'
import { allocateTiles, createGrid } from '../../src/lab/engine/grid.js'
import { BEAD } from '../../src/lab/idle/beads.js'
import { BEAD_COLOURS, CHESS } from '../../src/lab/idle/colours.js'
import { KNIGHT, PIECE_WIDTH, QUEEN } from '../../src/lab/idle/chess/art.js'
import { SQUARE, isLightSquare, placeBoard } from '../../src/lab/idle/chess/board.js'
import pieces from '../../src/lab/idle/chess/pieces.json'
import { HOPS, RUN_SECONDS, STAGES, ballAt, jumpAt, stageAt } from '../../src/lab/idle/chess/timeline.js'
import { IDLE_MS, idleOrder, stepIdle } from '../../src/lab/idle/schedule.js'

const WIDE = [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 1920, height: 1080 },
]
const PHONES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]
const TOPS = [0, 1200, 1201]
const FRAME = 1 / 60
const BOARD_WIDTH = 3 * SQUARE
const BOARD_HEIGHT = 2 * SQUARE
const GAP = 3 * PITCH

function pointersIn(viewport) {
  const points = []
  for (let x = 1; x < viewport.width; x += 11) {
    for (let y = 1; y < viewport.height; y += 47) points.push({ x, y })
  }
  return points
}

function expectRoomAround(board, viewport, top) {
  expect(board.left).toBeGreaterThanOrEqual(PITCH)
  expect(board.left + board.width).toBeLessThanOrEqual(viewport.width - PITCH)
  expect(board.top).toBeGreaterThanOrEqual(top + PITCH)
  expect(board.top + board.height).toBeLessThanOrEqual(top + viewport.height - PITCH)
}

function landings() {
  let time = 0
  const found = []
  for (const hop of HOPS) {
    if (hop.shape === 'squash') found.push(time + hop.seconds / 2)
    time += hop.seconds
  }
  return found
}

function engineFor(viewport, pointer) {
  const grid = createGrid(false)
  grid.width = viewport.width
  grid.height = viewport.height
  const engine = {
    grid,
    pointer: { inside: true, skipped: false, activeAt: 0, ...pointer },
    beads: { sprites: [], particles: [] },
    glows: [],
    idleEffects: [],
    idleBusy: false,
    spentAt: -1,
    fighter: null,
    chess: null,
    lastIdle: null,
  }
  allocateTiles(engine)
  return engine
}

function run(engine, from, seconds) {
  let now = from
  for (let k = 0; k < Math.round(seconds / FRAME); k++) {
    now += FRAME * 1000
    stepIdle(engine, now, FRAME)
  }
  return now
}

function moveAt(engine, now) {
  engine.pointer.activeAt = now
  return run(engine, now, FRAME)
}

function startOf(name) {
  let start = 0
  for (const stage of STAGES) {
    if (stage.name === name) return start
    start += stage.seconds
  }
  return null
}

function runTo(engine, seconds) {
  return run(engine, IDLE_MS - 100, 0.1 + seconds)
}

function chessEngine(pointer = { x: 900, y: 420 }) {
  const engine = engineFor(WIDE[0], pointer)
  engine.lastIdle = 'ryu'
  return engine
}

function beadSpots(sprite) {
  const spots = []
  sprite.tones.forEach((tone, index) => {
    if (tone) spots.push({ x: sprite.x + (index % sprite.width) * BEAD, y: sprite.y + Math.floor(index / sprite.width) * BEAD })
  })
  return spots
}

function closest(a, b) {
  let best = Infinity
  for (const p of beadSpots(a)) for (const q of beadSpots(b)) best = Math.min(best, Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)))
  return best
}

function edgeRoom(engine) {
  const { board } = engine.chess
  const { grid } = engine
  return Math.min(board.left, grid.width - board.left - board.width, board.top - grid.view.top, grid.view.top + grid.height - board.top - board.height)
}

function boardTiles(engine) {
  return engine.overlay.filter((tone) => tone === CHESS.board).length
}

describe('chess pieces', () => {
  test('are the grids from the storyboard, one bead per cell', () => {
    expect(pieces.knight).toHaveLength(21)
    expect(pieces.queen).toHaveLength(23)
    for (const line of [...pieces.knight, ...pieces.queen]) expect(line).toHaveLength(PIECE_WIDTH)
    for (const [piece, lines] of [[KNIGHT, pieces.knight], [QUEEN, pieces.queen]]) {
      expect(piece.tones).toHaveLength(PIECE_WIDTH * lines.length)
      lines.forEach((line, row) => [...line].forEach((cell, col) => {
        expect(piece.tones[row * PIECE_WIDTH + col]).toBe({ k: CHESS.ink, w: CHESS.white, '.': 0 }[cell])
      }))
    }
  })

  test('have their own bead colours: near-black and white', () => {
    expect(BEAD_COLOURS[CHESS.ink - 1]).toBe('#1A1A18')
    expect(BEAD_COLOURS[CHESS.white - 1]).toBe('#FFFFFF')
  })

  test('fit inside one square', () => {
    expect(SQUARE % PITCH).toBe(0)
    expect(PIECE_WIDTH * BEAD).toBeLessThanOrEqual(SQUARE)
    expect(Math.max(KNIGHT.rows, QUEEN.rows) * BEAD).toBeLessThanOrEqual(SQUARE - PITCH)
  })
})

describe('chess board placement', () => {
  test('lights the top-left square and alternates from there', () => {
    expect([0, 1, 2].map((across) => isLightSquare(across, 0))).toEqual([true, false, true])
    expect([0, 1, 2].map((across) => isLightSquare(across, 1))).toEqual([false, true, false])
  })

  test('on a wide screen it always finds room, fully on screen, on whole tiles, beside the pointer', () => {
    for (const viewport of WIDE) {
      for (const top of TOPS) {
        for (const pointer of pointersIn(viewport)) {
          const board = placeBoard({ ...viewport, top }, pointer)
          expect(board).not.toBeNull()
          expect(board.left % PITCH).toBe(0)
          expect(board.top % PITCH).toBe(0)
          expect([board.width, board.height]).toEqual([BOARD_WIDTH, BOARD_HEIGHT])
          expectRoomAround(board, viewport, top)
          const clear = pointer.x < board.left ? board.left - pointer.x : pointer.x - (board.left + board.width)
          expect(clear).toBeGreaterThanOrEqual(GAP)
        }
      }
    }
  })

  test('goes on the side with more room when it fits there', () => {
    const viewport = { ...WIDE[0], top: 0 }
    expect(placeBoard(viewport, { x: 300, y: 400 }).left).toBeGreaterThan(300)
    expect(placeBoard(viewport, { x: 980, y: 400 }).left).toBeLessThan(980)
    expect(placeBoard(viewport, { x: 1000, y: 400 }).left + BOARD_WIDTH).toBeLessThan(1000)
  })

  test('centres on the pointer height unless an edge is in the way', () => {
    const viewport = { ...WIDE[0], top: 0 }
    const middle = placeBoard(viewport, { x: 300, y: 400 })
    expect(Math.abs(middle.top + BOARD_HEIGHT / 2 - 400)).toBeLessThanOrEqual(PITCH)
    expect(placeBoard(viewport, { x: 300, y: 2 }).top).toBe(PITCH)
    expect(placeBoard(viewport, { x: 300, y: 798 }).top + BOARD_HEIGHT).toBe(800 - PITCH - (800 % PITCH))
  })

  test('is skipped on a narrow phone with the pointer mid-screen', () => {
    for (const viewport of PHONES) expect(placeBoard({ ...viewport, top: 0 }, { x: viewport.width / 2, y: viewport.height / 2 })).toBeNull()
  })

  test('wherever a phone has room the board is still whole on screen', () => {
    for (const viewport of PHONES) {
      for (const pointer of pointersIn(viewport)) {
        const board = placeBoard({ ...viewport, top: 0 }, pointer)
        if (board) expectRoomAround(board, viewport, 0)
      }
    }
  })

  test('checks both edges against the current viewport when the pointer is left over from a wider one', () => {
    expect(placeBoard({ width: 800, height: 800, top: 0 }, { x: 900, y: 420 })).toBeNull()
    for (const viewport of [...WIDE, ...PHONES, { width: 800, height: 800 }]) {
      for (const x of [-500, -1, viewport.width, viewport.width + 120, 2 * viewport.width]) {
        for (const y of [-300, 0, viewport.height + 200]) {
          const board = placeBoard({ ...viewport, top: 0 }, { x, y })
          if (board) expectRoomAround(board, viewport, 0)
        }
      }
    }
  })

  test('is skipped when the screen is shorter than the board', () => {
    expect(placeBoard({ width: 1280, height: BOARD_HEIGHT - 1, top: 0 }, { x: 300, y: 50 })).toBeNull()
  })
})

describe('chess sequence', () => {
  test('plays the storyboard stages in order and ends on its own', () => {
    expect(STAGES.map((stage) => stage.name)).toEqual(['bounce', 'unfold', 'rest', 'queen', 'wait', 'jump', 'capture', 'cool'])
    expect(RUN_SECONDS).toBeCloseTo(STAGES.reduce((total, stage) => total + stage.seconds, 0))
    let start = 0
    for (const stage of STAGES) {
      expect(stageAt(start + 1e-6)).toMatchObject({ name: stage.name })
      expect(stageAt(start + stage.seconds / 2).progress).toBeCloseTo(0.5)
      start += stage.seconds
    }
    expect(stageAt(RUN_SECONDS)).toBeNull()
    expect(RUN_SECONDS).toBeGreaterThan(5)
    expect(RUN_SECONDS).toBeLessThan(9)
  })

  test('the ball comes in high over the top-right square and lands on the floor, squashed', () => {
    const start = ballAt(0)
    expect(start.across).toBeGreaterThan(2)
    expect(start.lift).toBeGreaterThan(1)
    for (const time of landings()) expect(ballAt(time)).toMatchObject({ lift: 0, shape: 'squashed' })
    expect(ballAt(0.1).shape).toBe('round')
    expect(ballAt(0.1).lift).toBeGreaterThan(1.4)
  })

  test('the ball stretches as it leaves the floor on each rebound', () => {
    let time = 0
    for (const hop of HOPS) {
      if (hop.shape === 'arc') {
        expect(ballAt(time + hop.seconds * 0.1).shape).toBe('stretched')
        expect(ballAt(time + hop.seconds * 0.5).shape).toBe('round')
      }
      time += hop.seconds
    }
  })

  test('each bounce is lower than the one before and the last lands on the knight square', () => {
    const arcs = HOPS.filter((hop) => hop.shape !== 'squash').map((hop) => hop.height)
    arcs.slice(1).forEach((height, index) => expect(height).toBeLessThan(arcs[index]))
    expect(HOPS.at(-1).to).toBe(0.5)
    expect(ballAt(STAGES[0].seconds)).toMatchObject({ across: 0.5, lift: 0 })
  })

  test('the knight jumps two across then one up and lands exactly on the queen', () => {
    expect(jumpAt(0)).toEqual({ across: 0, up: 0 })
    const end = jumpAt(1)
    expect(end.across).toBe(2)
    expect(end.up).toBeCloseTo(1, 9)
    const steps = Array.from({ length: 21 }, (_, k) => jumpAt(k / 20))
    steps.slice(1).forEach((step, index) => expect(step.across).toBeGreaterThanOrEqual(steps[index].across))
    expect(steps.every((step) => step.up >= 0)).toBe(true)
  })
})

describe('chess in the idle schedule', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { scrollY: 0 })
    vi.stubGlobal('Element', class {})
    vi.stubGlobal('document', { elementFromPoint: () => null, querySelectorAll: () => [] })
  })

  afterEach(() => vi.unstubAllGlobals())

  test('the order alternates, starting with the fighter', () => {
    expect(idleOrder(null)).toEqual(['ryu', 'chess'])
    expect(idleOrder('ryu')).toEqual(['chess', 'ryu'])
    expect(idleOrder('chess')).toEqual(['ryu', 'chess'])
  })

  test('idle periods alternate between the fighter and chess', () => {
    const engine = engineFor(WIDE[0], { x: 900, y: 420 })
    const seen = []
    let now = IDLE_MS - 100
    for (let period = 0; period < 4; period++) {
      now = run(engine, now, 0.2)
      seen.push(engine.fighter ? 'ryu' : engine.chess ? 'chess' : null)
      now = moveAt(engine, now)
      expect(engine.fighter || engine.chess).toBeNull()
      now = run(engine, now, IDLE_MS / 1000 - 0.1)
    }
    expect(seen).toEqual(['ryu', 'chess', 'ryu', 'chess'])
  })

  test('the fighter plays instead when chess has no room', () => {
    const engine = engineFor({ width: 1280, height: BOARD_HEIGHT - PITCH }, { x: 900, y: 80 })
    engine.lastIdle = 'ryu'
    run(engine, IDLE_MS - 100, 0.2)
    expect(engine.chess).toBeNull()
    expect(engine.fighter).not.toBeNull()
    expect(engine.lastIdle).toBe('ryu')
  })

  test('a whole run draws the board and pieces, ends on its own, leaves the grid as it was and does not come back until the pointer moves', () => {
    const engine = engineFor(WIDE[0], { x: 900, y: 420 })
    engine.lastIdle = 'ryu'
    let now = run(engine, IDLE_MS - 100, 0.2)
    expect(engine.chess).not.toBeNull()
    now = run(engine, now, 0.5)
    expect(boardTiles(engine)).toBeGreaterThan(0)
    now = run(engine, now, 2.4)
    expect(engine.beads.sprites.some((sprite) => sprite.tones.includes(CHESS.ink))).toBe(true)
    now = run(engine, now, RUN_SECONDS)
    expect(engine.chess).toBeNull()
    run(engine, now, 1)
    expect(engine.chess).toBeNull()
    expect(engine.fighter).toBeNull()
    expect(boardTiles(engine)).toBe(0)
    expect(engine.beads.sprites).toHaveLength(0)
    expect(engine.beads.particles).toHaveLength(0)
    expect(engine.idleEffects).toHaveLength(0)
    expect(engine.spentAt).toBe(engine.pointer.activeAt)
  })

  test.each([0.5, 2.5, 4.2])('a pointer move %s seconds in scatters the pieces into beads and clears the board', (age) => {
    const engine = engineFor(WIDE[0], { x: 900, y: 420 })
    engine.lastIdle = 'ryu'
    let now = run(engine, IDLE_MS - 100, 0.1 + age)
    const shown = engine.chess.shown.length
    expect(shown).toBeGreaterThan(0)
    now = moveAt(engine, now)
    expect(engine.chess).toBeNull()
    expect(boardTiles(engine)).toBe(0)
    expect(engine.beads.sprites).toHaveLength(0)
    expect(engine.idleEffects).toHaveLength(shown)
    run(engine, now, 0.2)
    expect(engine.idleEffects).toHaveLength(0)
    expect(engine.beads.particles).toHaveLength(0)
  })

  test('reduced motion clears it at once without scattering', () => {
    const engine = engineFor(WIDE[0], { x: 900, y: 420 })
    engine.lastIdle = 'ryu'
    const now = run(engine, IDLE_MS - 100, 1.5)
    expect(engine.chess).not.toBeNull()
    engine.grid.reduced = true
    run(engine, now, FRAME)
    expect(engine.chess).toBeNull()
    expect(engine.idleEffects).toHaveLength(0)
    expect(boardTiles(engine)).toBe(0)
  })

  test('a pointer move after the capture cancels its wave, heat and shake and leaves the pointer\'s own effects alone', () => {
    const engine = chessEngine()
    let now = runTo(engine, startOf('capture') + 0.3)
    expect(engine.idleHeat).not.toBeNull()
    expect(engine.idleHeat.some((heat) => heat >= LIT)).toBe(true)
    expect(engine.grid.shake).toBeGreaterThan(0)
    expect(engine.grid.effects).toHaveLength(0)
    expect(engine.grid.heat.every((heat) => heat === 0)).toBe(true)
    const pointerEffect = { step: () => true }
    engine.grid.effects.push(pointerEffect)
    engine.grid.heat[5] = 0.8
    now = moveAt(engine, now)
    expect(engine.chess).toBeNull()
    expect(engine.idleHeat).toBeNull()
    expect(engine.grid.shake).toBe(0)
    expect(engine.grid.effects).toEqual([pointerEffect])
    expect(engine.grid.heat[5]).toBeCloseTo(0.8, 6)
    run(engine, now, 0.3)
    expect(engine.idleHeat).toBeNull()
    expect(boardTiles(engine)).toBe(0)
    expect(engine.beads.particles).toHaveLength(0)
  })

  test('a stronger shake from elsewhere is kept when the capture is cancelled', () => {
    const engine = chessEngine()
    const now = runTo(engine, startOf('capture') + 0.3)
    engine.grid.shake = 20
    moveAt(engine, now)
    expect(engine.grid.shake).toBe(20)
  })

  test('the capture shake never reaches past the room between the board and the viewport edge', () => {
    const engine = chessEngine({ x: 300, y: 2 })
    let now = runTo(engine, startOf('capture'))
    const room = edgeRoom(engine)
    expect(room).toBeGreaterThanOrEqual(PITCH)
    let most = 0
    for (let k = 0; k < 30; k++) {
      now = run(engine, now, FRAME)
      most = Math.max(most, engine.grid.shake)
    }
    expect(most).toBeGreaterThan(0)
    expect(most).toBeLessThanOrEqual(room)
  })

  test('the capture rings have faded before the cooldown and are gone once it starts', () => {
    const engine = chessEngine()
    const now = runTo(engine, startOf('cool') - 0.03)
    expect(engine.chess.stage).toBe('capture')
    expect(engine.idleHeat.every((heat) => heat < LIT)).toBe(true)
    run(engine, now, 0.05)
    expect(engine.chess.stage).toBe('cool')
    expect(engine.idleHeat).toBeNull()
  })

  test('reduced motion switched on during the scatter stops it at once', () => {
    const engine = chessEngine()
    let now = runTo(engine, startOf('wait') + 0.2)
    now = moveAt(engine, now)
    expect(engine.idleEffects.length).toBeGreaterThan(0)
    expect(engine.beads.particles.length).toBeGreaterThan(0)
    engine.grid.reduced = true
    run(engine, now, FRAME)
    expect(engine.idleEffects).toHaveLength(0)
    expect(engine.beads.particles).toHaveLength(0)
  })

  test('halfway through the unfold the head, muzzle and neck are whole while the lower body still glows', () => {
    const engine = chessEngine()
    runTo(engine, startOf('unfold') + STAGES[1].seconds / 2)
    const knight = engine.chess.shown[0]
    const rows = knight.tones.length / PIECE_WIDTH
    const visible = [...Array(rows).keys()].filter((row) => knight.tones.slice(row * PIECE_WIDTH, (row + 1) * PIECE_WIDTH).some(Boolean))
    expect(visible[0]).toBe(0)
    for (let i = 0; i < 15 * PIECE_WIDTH; i++) expect(knight.tones[i]).toBe(KNIGHT.tones[i])
    expect(knight.tones.some((tone) => CHESS.fire.includes(tone))).toBe(true)
  })

  test('mid-jump there is a clear gap between the knight and the queen, and takeoff beads on the start square', () => {
    const engine = chessEngine()
    runTo(engine, startOf('jump') + STAGES[5].seconds / 2)
    const [knight, queen] = engine.chess.shown
    expect(closest(knight, queen)).toBeGreaterThanOrEqual(3 * BEAD)
    const start = engine.chess.board.left + SQUARE
    expect(engine.beads.particles.filter((bead) => bead.x < start && bead.tone === CHESS.ash[2]).length).toBeGreaterThanOrEqual(2)
  })

  test('in the cooldown the knight fades toward the tile colour', () => {
    const engine = chessEngine()
    runTo(engine, startOf('cool') + STAGES[7].seconds * 0.55)
    const [knight] = engine.chess.shown
    expect(knight.tones.includes(CHESS.ink)).toBe(false)
    expect(knight.tones.includes(CHESS.board)).toBe(true)
  })
})

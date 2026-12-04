import { describe, expect, test } from 'vitest'
import { newGame, playerMove, shuffled, solverDone, undoMove } from '../../src/figures/pushSwap/game.js'
import { showMeUpdate, stepUpdate, stopUpdate } from '../../src/figures/pushSwap/round.js'
import { programMoves } from '../../src/figures/pushSwap/program.js'
import { changes, outOfPlace, sorted } from '../../src/figures/pushSwap/stacks.js'
import { advance, createMotion } from '../../src/figures/pushSwap/motion.js'
import { barColour } from '../../src/figures/pushSwap/ramp.js'
import { regionsFor, topHit } from '../../src/figures/pushSwap/geometry.js'
import { OPERATIONS } from '../pushSwapRules.js'

const initial = shuffled(4242, 8)
const plan = programMoves(initial)

function scene(game) {
  return { a: game.a, b: game.b, isSorted: sorted(game.a, game.b) }
}

describe('push_swap game', () => {
  test('moves and undo keep the log in step with the stacks', () => {
    const moved = ['pb', 'ra', 'sa'].reduce(playerMove, newGame(initial))
    expect(moved.moves).toEqual(['pb', 'ra', 'sa'])
    const expected = ['pb', 'ra'].reduce((stacks, command) => OPERATIONS[command](stacks), { a: initial, b: [] })
    const undone = undoMove(moved)
    expect({ a: undone.a, b: undone.b }).toEqual(expected)
    expect(undone.moves).toEqual(['pb', 'ra'])
  })

  test('Show me plays, pauses, steps and stops back to the visitor game', () => {
    const own = playerMove(newGame(initial), 'pb')
    const playing = showMeUpdate(plan)(own)
    expect(playing).toMatchObject({ program: true, playing: true, moves: [] })
    const paused = showMeUpdate(plan)(playing)
    expect(paused.playing).toBe(false)
    const stepped = stepUpdate(plan)(stepUpdate(plan)(paused))
    expect(stepped.moves).toEqual(plan.slice(0, 2))
    expect(stepped.playing).toBe(false)
    expect(playerMove(stepped, 'sa')).toBe(stepped)
    expect(stopUpdate(stepped)).toBe(own)
  })

  test('stepping through the whole plan sorts the stacks and finishes', () => {
    let game = newGame(initial)
    for (let i = 0; i < plan.length + 2; i += 1) game = stepUpdate(plan)(game)
    expect(sorted(game.a, game.b)).toBe(true)
    expect(solverDone(game, plan)).toBe(true)
    expect(game.moves).toEqual(plan)
  })

  test('a move that changes nothing is not played, counted or logged', () => {
    const start = newGame(initial)
    for (const command of ['pa', 'sb', 'rb', 'rrb']) {
      expect(changes(start.a, start.b, command)).toBe(false)
      expect(playerMove(start, command)).toBe(start)
    }
    expect(changes(start.a, start.b, 'rr')).toBe(true)
    expect(changes([1], [], 'ra')).toBe(false)
    expect(playerMove(start, 'rr').count).toBe(1)
  })

  test('out of place counts values not on their sorted row', () => {
    expect(outOfPlace([1, 2, 3], 3)).toBe(0)
    expect(outOfPlace([2, 1, 3], 3)).toBe(2)
    expect(outOfPlace([1, 2], 3)).toBe(1)
  })
})

describe('push_swap drawing', () => {
  test('moves queue: each state is shown in turn and quick input speeds up without skipping', () => {
    const motion = createMotion()
    let game = newGame(initial)
    advance(motion, scene(game), 0)
    const states = []
    for (const command of ['pb', 'pb', 'ra']) {
      game = playerMove(game, command)
      advance(motion, scene(game), 300)
      states.push(game)
    }
    const first = advance(motion, scene(game), 300)
    expect(first.step.to.get(game.a[0])).toBeDefined()
    expect(first.settled).toBe(false)
    let now = 300
    const seen = new Set()
    while (!advance(motion, scene(game), now).settled) {
      seen.add(motion.step)
      now += 16
    }
    expect(seen.size).toBe(3)
    expect(now - 300).toBeGreaterThan(3 * 80)
    expect(now - 300).toBeLessThan(3 * 190 + 64)
  })

  test('bars run through the fire ramp from the first value to the last', () => {
    const colours = Array.from({ length: 8 }, (_, index) => barColour(index + 1, 8))
    expect(new Set(colours).size).toBe(8)
    expect(colours.every((colour) => /^#[0-9a-f]{6}$/.test(colour))).toBe(true)
  })

  test('the top bar of each stack is the push target', () => {
    const width = 650
    const [a, b] = regionsFor(width)
    const stacks = { a: [2, 1], b: [3] }
    expect(topHit({ x: a.x + 30, y: 4 }, width, 3, stacks)).toBe('pb')
    expect(topHit({ x: b.x + 30, y: 4 }, width, 3, stacks)).toBe('pa')
    expect(topHit({ x: a.x + 30, y: 200 }, width, 3, stacks)).toBe(null)
    expect(topHit({ x: b.x + 30, y: 4 }, width, 3, { a: [1, 2, 3], b: [] })).toBe(null)
  })
})

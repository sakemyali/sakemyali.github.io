import { describe, expect, test } from 'vitest'
import { shuffled } from '../../src/figures/pushSwap/game.js'
import { programMoves } from '../../src/figures/pushSwap/program.js'
import { shortestMoves } from '../../src/figures/pushSwap/shortest.js'
import { moversOf } from '../../src/figures/pushSwap/preview.js'
import { operate, sorted } from '../../src/figures/pushSwap/stacks.js'
import { readKey } from '../../src/figures/pushSwap/keys.js'
import { announcement, outcomeLine } from '../../src/figures/pushSwap/words.js'

function play(initial, moves) {
  return moves.reduce((stacks, command) => operate(stacks.a, stacks.b, command), { a: initial, b: [] })
}

function element(pressable) {
  return { closest: (selector) => (pressable && selector.includes('button') ? {} : null) }
}

function keyEvent(key, target = element(false)) {
  return { key, target, defaultPrevented: false, metaKey: false, ctrlKey: false, altKey: false, repeat: false }
}

describe('the fewest moves for a shuffle', () => {
  test('sorts the shuffle and never takes more moves than the solver', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const initial = shuffled(seed, 5)
      const fewest = shortestMoves(initial)
      const result = play(initial, fewest)
      expect(sorted(result.a, result.b)).toBe(true)
      expect(fewest.length).toBeLessThanOrEqual(programMoves(initial).length)
    }
  })

  test('one swap away takes one move', () => {
    expect(shortestMoves([2, 1, 3, 4, 5])).toEqual(['sa'])
  })

  test('no move is needed when A is already sorted', () => {
    expect(shortestMoves([1, 2, 3])).toEqual([])
  })
})

describe('move previews', () => {
  const stacks = { a: [3, 1, 2], b: [5, 4] }

  test('a push shows only the bar that crosses', () => {
    expect(moversOf(stacks, 'pb')).toEqual([{ value: 3, from: { side: 0, index: 0 }, to: { side: 1, index: 0 } }])
  })

  test('a rotation shows only the bar that goes round', () => {
    expect(moversOf(stacks, 'ra')).toEqual([{ value: 3, from: { side: 0, index: 0 }, to: { side: 0, index: 2 } }])
    expect(moversOf(stacks, 'rrb')).toEqual([{ value: 4, from: { side: 1, index: 1 }, to: { side: 1, index: 0 } }])
  })

  test('a move on both stacks shows one bar on each', () => {
    expect(moversOf(stacks, 'ss').map((mover) => mover.value)).toEqual([3, 5])
  })

  test('a move with nothing to move shows nothing', () => {
    expect(moversOf({ a: [1], b: [] }, 'pa')).toEqual([])
    expect(moversOf({ a: [1], b: [] }, 'sa')).toEqual([])
  })
})

describe('Space and the finish words', () => {
  test('Space pauses the answer unless a button has focus', () => {
    expect(readKey(keyEvent(' '))).toEqual({ control: 'pause' })
    expect(readKey(keyEvent(' ', element(true)))).toBe(null)
  })

  test('the finish compares without scolding', () => {
    const fewest = { kind: 'fewest', moves: ['sa', 'ra'] }
    expect(outcomeLine(2, fewest)).toBe('Sorted in 2 moves, the fewest possible.')
    expect(outcomeLine(5, fewest)).toBe('Sorted in 5 moves. The fewest for this shuffle is 2.')
    const solver = { kind: 'solver', moves: ['sa', 'ra', 'pb'] }
    expect(outcomeLine(2, solver)).toBe("Sorted in 2 moves, fewer than the solver's 3.")
    expect(outcomeLine(4, solver)).toBe('Sorted in 4 moves. The solver took 3.')
  })

  test('the finish says sorted before the fewest count arrives', () => {
    expect(outcomeLine(3, null)).toBe('Sorted in 3 moves.')
    const game = { a: [1, 2, 3], b: [], note: 'sa', count: 1, program: null, playing: false }
    expect(announcement(game, null, true)).toContain('Sorted in 1 move.')
    expect(announcement({ ...game, a: [2, 1, 3] }, null, false)).not.toContain('Sorted')
  })
})

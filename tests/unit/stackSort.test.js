import { describe, expect, test } from 'vitest'
import { PAINTERS } from '../../src/lab/painters.js'
import { OPERATIONS } from '../pushSwapRules.js'

const COLS = 60
const ROWS = 16
const SIZES = [
  [60, 16],
  [34, 12],
  [16, 8],
]
const FRAME_SECONDS = 1 / 60
const RUN_SECONDS = 90
const SETTLED_FRAMES = 6
const RAIL = 1
const SHORTEST_BAR = 2
const CYCLES = 3
const KNOCK_WATCH_SECONDS = 1.2
const MID_SORT_SECONDS = 6
const LEVEL_SECONDS = 20

function cold() {
  return 0
}

function hot() {
  return 1
}

function createFigure(cols = COLS, rows = ROWS) {
  return PAINTERS['push-swap'].create(cols, rows)
}

function readCells(figure, cols = COLS, rows = ROWS) {
  return Array.from({ length: rows }, (_, row) => Array.from({ length: cols }, (_, col) => figure.level(col, row)))
}

function railColumns(cells) {
  return Array.from({ length: COLS }, (_, col) => col).filter((col) => cells.some((row) => row[col] === RAIL))
}

function barLength(cells, row, rail, end) {
  let length = 0
  while (rail + 1 + length < end && cells[row][rail + 1 + length] >= SHORTEST_BAR) length++
  return length
}

function isClearAfter(cells, row, from, end) {
  return cells[row].slice(from, end).every((level) => level === 0)
}

function readStack(cells, rows, rail, end) {
  const lengths = []
  for (const row of rows) {
    const length = barLength(cells, row, rail, end)
    if (!isClearAfter(cells, row, rail + 1 + length, end)) return null
    lengths.push(length)
  }
  const height = lengths.includes(0) ? lengths.indexOf(0) : lengths.length
  if (lengths.slice(height).some((length) => length > 0)) return null
  return lengths.slice(0, height)
}

function valuesOf(stack, order) {
  return stack.map((length) => order.indexOf(length) + 1)
}

function readStacks(cells) {
  const rails = railColumns(cells)
  if (rails.length !== 2) return null
  const rows = cells.map((_, row) => row).filter((row) => cells[row][rails[0]] === RAIL)
  const a = readStack(cells, rows, rails[0], rails[1])
  const b = readStack(cells, rows, rails[1], COLS)
  if (!a || !b) return null
  const lengths = [...a, ...b]
  if (lengths.length !== rows.length || new Set(lengths).size !== lengths.length) return null
  const order = [...lengths].sort((first, second) => first - second)
  return { a: valuesOf(a, order), b: valuesOf(b, order) }
}

function isSorted(stacks) {
  return stacks.b.length === 0 && stacks.a.every((value, index) => value === index + 1)
}

function sameStacks(first, second) {
  return JSON.stringify(first) === JSON.stringify(second)
}

function settledStates(figure, seconds, heatAt = cold) {
  const states = []
  let candidate = null
  let held = 0
  for (let frame = 0; frame < seconds / FRAME_SECONDS; frame++) {
    figure.step(FRAME_SECONDS, heatAt)
    const stacks = readStacks(readCells(figure))
    held = stacks && candidate && sameStacks(stacks, candidate) ? held + 1 : 1
    candidate = stacks
    if (stacks && held === SETTLED_FRAMES && !sameStacks(states.at(-1), stacks)) states.push(stacks)
  }
  return states
}

function operationBetween(before, after) {
  return Object.keys(OPERATIONS).find((name) => sameStacks(OPERATIONS[name](before), after)) ?? null
}

function isReshuffle(before, after) {
  return isSorted(before) && after.b.length === 0 && !isSorted(after)
}

function illegalSteps(states) {
  return states.slice(1).flatMap((after, index) => {
    const before = states[index]
    if (operationBetween(before, after) || isReshuffle(before, after)) return []
    return [{ before, after }]
  })
}

function cycles(states) {
  return states.slice(1).filter((after, index) => isReshuffle(states[index], after)).length
}

function lastSettled(figure, seconds) {
  return settledStates(figure, seconds).at(-1)
}

describe('push_swap grid figure', () => {
  test('it only ever applies legal push_swap operations and each shuffle ends sorted', () => {
    const states = settledStates(createFigure(), RUN_SECONDS)
    expect(isSorted(states[0])).toBe(true)
    expect(illegalSteps(states)).toEqual([])
    expect(cycles(states)).toBeGreaterThanOrEqual(CYCLES)
  })

  test('heat across the figure reshuffles it in the middle of a sort', () => {
    const struck = createFigure()
    const calm = createFigure()
    const before = lastSettled(struck, MID_SORT_SECONDS)
    expect(sameStacks(lastSettled(calm, MID_SORT_SECONDS), before)).toBe(true)
    expect(isSorted(before)).toBe(false)
    struck.step(FRAME_SECONDS, hot)
    calm.step(FRAME_SECONDS, cold)
    const after = lastSettled(struck, KNOCK_WATCH_SECONDS)
    expect(after.b).toEqual([])
    expect(operationBetween(before, after)).toBeNull()
    expect(sameStacks(after, lastSettled(calm, KNOCK_WATCH_SECONDS))).toBe(false)
  })

  test.each(SIZES)('levels stay within 0..4 at %i x %i, cold and hot', (cols, rows) => {
    for (const heatAt of [cold, hot]) {
      const figure = createFigure(cols, rows)
      for (let frame = 0; frame < LEVEL_SECONDS / FRAME_SECONDS; frame++) {
        figure.step(FRAME_SECONDS, heatAt)
        const outside = readCells(figure, cols, rows).flat().filter((level) => !Number.isInteger(level) || level < 0 || level > 4)
        expect(outside).toEqual([])
      }
    }
  })
})

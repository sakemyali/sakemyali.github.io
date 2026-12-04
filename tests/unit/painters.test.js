import { describe, expect, test } from 'vitest'
import { PAINTERS } from '../../src/lab/painters.js'

const SIZES = [
  [56, 33],
  [40, 24],
  [20, 14],
  [16, 12],
  [12, 9],
]
const TIMES = [0, 3.7, 12.4]
const STEPS = [0, 0.4, 1.3, 2.9, 4.1, 6.2]
const CONTEXTS = [
  { focus: null, pointer: null },
  { focus: '0', pointer: null },
]

function cold() {
  return 0
}

function collectCells(seen, cols, rows, readLevel) {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) seen.add(readLevel(col, row))
  }
}

function functionTones(paint, cols, rows) {
  const seen = new Set()
  for (const t of TIMES) collectCells(seen, cols, rows, (col, row) => paint(col, row, cols, rows, t))
  return [...seen]
}

function figureTones(painter, cols, rows) {
  const seen = new Set()
  const figure = painter.create(cols, rows)
  for (const context of CONTEXTS) {
    for (const seconds of STEPS) {
      figure.step(seconds, cold, context)
      collectCells(seen, cols, rows, figure.level)
    }
  }
  return [...seen]
}

function tones(painter, cols, rows) {
  if (typeof painter === 'function') return functionTones(painter, cols, rows)
  return figureTones(painter, cols, rows)
}

function isPainter(painter) {
  return typeof painter === 'function' || typeof painter.create === 'function'
}

function isTone(value) {
  return Number.isInteger(value) && value >= 0 && value <= 4
}

const cases = Object.entries(PAINTERS).flatMap(([name, painter]) =>
  SIZES.map(([cols, rows]) => ({ name, painter, cols, rows })),
)

describe('painters', () => {
  test('there is at least one painter', () => {
    expect(cases.length).toBeGreaterThan(0)
  })

  test('every painter is a function or a figure with create', () => {
    expect(Object.values(PAINTERS).every(isPainter)).toBe(true)
  })

  test.each(cases)('$name at $cols x $rows', ({ painter, cols, rows }) => {
    const seen = tones(painter, cols, rows)
    expect(seen.filter((value) => !isTone(value))).toEqual([])
    expect(seen).toContain(4)
    expect(seen.length).toBeGreaterThanOrEqual(3)
  })
})

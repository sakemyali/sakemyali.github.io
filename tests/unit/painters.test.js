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

function tones(paint, cols, rows) {
  const seen = new Set()
  for (const t of TIMES) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        seen.add(paint(col, row, cols, rows, t))
      }
    }
  }
  return [...seen]
}

const cases = Object.entries(PAINTERS).flatMap(([name, paint]) =>
  SIZES.map(([cols, rows]) => ({ name, paint, cols, rows })),
)

const isTone = (v) => Number.isInteger(v) && v >= 0 && v <= 4

describe('painters', () => {
  test('there is at least one painter', () => {
    expect(cases.length).toBeGreaterThan(0)
  })

  test.each(cases)('$name at $cols x $rows', ({ paint, cols, rows }) => {
    const seen = tones(paint, cols, rows)
    expect(seen.filter((v) => !isTone(v))).toEqual([])
    expect(seen).toContain(4)
    expect(seen.length).toBeGreaterThanOrEqual(3)
  })
})

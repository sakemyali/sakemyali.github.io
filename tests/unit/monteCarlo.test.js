import { describe, expect, test } from 'vitest'
import { PAINTERS } from '../../src/lab/painters.js'

const COLS = 40
const ROWS = 24
const SIZES = [
  [56, 33],
  [40, 24],
  [20, 14],
  [12, 9],
]
const FRAME_SECONDS = 1 / 60
const FRAMES = 900
const PATH_TONES = [2, 3]
const MEAN_TONE = 4
const AFTER_FLARE_SECONDS = 1.2

function cold() {
  return 0
}

function hot() {
  return 1
}

function hotOnly(target) {
  return (col, row) => (col === target.col && row === target.row ? 1 : 0)
}

function createFigure(cols = COLS, rows = ROWS) {
  return PAINTERS.hero.create(cols, rows)
}

function snapshot(figure, cols = COLS, rows = ROWS) {
  const cells = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) cells.push(figure.level(col, row))
  }
  return cells
}

function runFrames(figure, count, heatAt) {
  const frames = []
  for (let k = 0; k < count; k++) {
    figure.step(FRAME_SECONDS, heatAt)
    frames.push(snapshot(figure).join(''))
  }
  return frames
}

function columnOf(cells, col) {
  return Array.from({ length: ROWS }, (_, row) => cells[row * COLS + col])
}

function meanRowsByColumn(cells) {
  return Array.from({ length: COLS }, (_, col) => columnOf(cells, col).indexOf(MEAN_TONE))
}

function pathCellCount(cells) {
  return cells.filter((level) => PATH_TONES.includes(level)).length
}

function pathCellInMiddle(cells) {
  const col = Math.floor(COLS / 2)
  const row = columnOf(cells, col).findIndex((level) => PATH_TONES.includes(level))
  return { col, row }
}

function afterHeat(heatAt) {
  const figure = createFigure()
  figure.step(FRAME_SECONDS, heatAt)
  figure.step(AFTER_FLARE_SECONDS, cold)
  return snapshot(figure)
}

function lostColumns(cells, isLit) {
  return Array.from({ length: COLS }, (_, col) => col).filter((col) => !columnOf(cells, col).some(isLit))
}

describe('Monte Carlo figure', () => {
  test('the same seed gives the same frames', () => {
    const first = runFrames(createFigure(), FRAMES, cold)
    const second = runFrames(createFigure(), FRAMES, cold)
    expect(second).toEqual(first)
    expect(new Set(first).size).toBeGreaterThan(10)
  })

  test.each(SIZES)('levels stay within 0..4 at %i x %i, cold and hot', (cols, rows) => {
    for (const heatAt of [cold, hot]) {
      const figure = createFigure(cols, rows)
      for (let k = 0; k < FRAMES; k++) {
        figure.step(FRAME_SECONDS, heatAt)
        const outside = snapshot(figure, cols, rows).filter((level) => !Number.isInteger(level) || level < 0 || level > 4)
        expect(outside).toEqual([])
      }
    }
  })

  test('a hot cell knocks a path out and the mean moves', () => {
    const target = pathCellInMiddle(snapshot(createFigure()))
    expect(target.row).toBeGreaterThanOrEqual(0)
    const calm = afterHeat(cold)
    const knocked = afterHeat(hotOnly(target))
    expect(pathCellCount(knocked)).toBeLessThan(pathCellCount(calm))
    expect(meanRowsByColumn(knocked)).not.toEqual(meanRowsByColumn(calm))
  })

  test('under reduced motion step(0) shows the finished fan and ignores heat', () => {
    const still = createFigure()
    still.step(0, cold)
    const heated = createFigure()
    heated.step(0, hot)
    const cells = snapshot(still)
    expect(snapshot(heated)).toEqual(cells)
    expect(lostColumns(cells, (level) => level === MEAN_TONE)).toEqual([])
    expect(lostColumns(cells, (level) => level >= PATH_TONES[0])).toEqual([])
    expect(columnOf(cells, COLS - 1).some((level) => PATH_TONES.includes(level))).toBe(true)
  })
})

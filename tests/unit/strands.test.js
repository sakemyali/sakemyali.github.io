import { describe, expect, test } from 'vitest'
import { experience } from '../../src/data/index.js'
import { PAINTERS } from '../../src/lab/painters.js'

const COLS = 120
const ROWS = 40
const SIZES = [
  [120, 40],
  [56, 19],
  [24, 14],
]
const MONTHS = 12
const YEAR = 2026
const FRAY_MONTHS = 2
const OUTSIDE_SHARE = 0.15
const FRAME_SECONDS = 1 / 60
const FRAMES = 240
const POINTER = { col: 100, row: 20 }
const NEAR_POINTER = 6
const PARTED_SHARE = 0.4
const CLOSE_SECONDS = 2
const FOCUS_LEVELS = [0, 1, 4]

function cold() {
  return 0
}

function hot() {
  return 1
}

function createFigure(cols = COLS, rows = ROWS) {
  return PAINTERS.experience.create(cols, rows)
}

function snapshot(figure, cols = COLS, rows = ROWS) {
  const cells = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) cells.push(figure.level(col, row))
  }
  return cells
}

function stillFocused(focus) {
  const figure = createFigure()
  figure.step(0, cold, { focus, pointer: null })
  return snapshot(figure)
}

function partStart(part) {
  if (part.year < YEAR) return 0
  if (part.year > YEAR) return MONTHS
  return part.from - 1
}

function partEnd(part) {
  if (part.year > YEAR || part.to === null) return MONTHS
  if (part.year < YEAR) return 0
  return part.to
}

function roleSpan(role) {
  return { start: Math.min(...role.months.map(partStart)), end: Math.max(...role.months.map(partEnd)) }
}

function monthOfCell(index) {
  return Math.floor(((index % COLS) / COLS) * MONTHS)
}

function accentByMonth(cells) {
  const months = Array(MONTHS).fill(0)
  cells.forEach((level, index) => {
    if (level === 4) months[monthOfCell(index)]++
  })
  return months
}

function isInFrayedSpan(span, month) {
  return month >= span.start - FRAY_MONTHS && month < span.end + FRAY_MONTHS
}

function count(cells, keep) {
  return cells.filter(keep).length
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0)
}

function distanceFrom(index, centre) {
  return Math.hypot((index % COLS) - centre.col, Math.floor(index / COLS) - centre.row)
}

function litNear(cells, centre, radius) {
  return count(cells.map((level, index) => level > 0 && distanceFrom(index, centre) <= radius), Boolean)
}

function contextAt(frame) {
  const focus = frame % 3 === 0 ? null : String(frame % 4)
  return { focus, pointer: frame % 5 === 0 ? POINTER : null }
}

function runFrames(figure, heatFor) {
  const frames = []
  for (let frame = 0; frame < FRAMES; frame++) {
    figure.step(FRAME_SECONDS, heatFor(frame), contextAt(frame))
    frames.push(snapshot(figure).join(''))
  }
  return frames
}

function stepFor(figure, seconds, context) {
  for (let elapsed = 0; elapsed < seconds; elapsed += FRAME_SECONDS) figure.step(FRAME_SECONDS, cold, context)
}

describe('Experience strands figure', () => {
  test.each(SIZES)('levels stay within 0..4 at %i x %i', (cols, rows) => {
    const figure = createFigure(cols, rows)
    for (let frame = 0; frame < FRAMES; frame++) {
      figure.step(FRAME_SECONDS, frame % 7 === 0 ? hot : cold, contextAt(frame))
      const outside = snapshot(figure, cols, rows).filter((level) => !Number.isInteger(level) || level < 0 || level > 4)
      expect(outside).toEqual([])
    }
  })

  test('the same seed gives the same frames', () => {
    const heatFor = (frame) => (frame % 7 === 0 ? hot : cold)
    const first = runFrames(createFigure(), heatFor)
    expect(runFrames(createFigure(), heatFor)).toEqual(first)
    expect(new Set(first).size).toBeGreaterThan(10)
  })

  test.each(experience.map((role, index) => [index, role.company, roleSpan(role)]))('role %i (%s) shows only within its months and fray', (index, _, span) => {
    const months = accentByMonth(stillFocused(String(index)))
    const outside = sum(months.filter((_, month) => !isInFrayedSpan(span, month)))
    const missing = months.map((value, month) => ({ value, month })).filter((entry) => entry.month >= span.start && entry.month < span.end && entry.value === 0)
    expect(missing).toEqual([])
    expect(outside / sum(months)).toBeLessThan(OUTSIDE_SHARE)
  })

  test('focus puts the accent only on the focused role and lowers the others', () => {
    const unfocused = stillFocused(null)
    expect(count(unfocused, (level) => level === 4)).toBe(0)
    const accents = experience.map((_, index) => {
      const cells = stillFocused(String(index))
      expect(count(cells, (level) => !FOCUS_LEVELS.includes(level))).toBe(0)
      expect(count(cells, (level) => level === 4)).toBeGreaterThan(0)
      expect(count(cells, (level) => level > 0 && level < 4)).toBeLessThan(count(unfocused, (level) => level > 0))
      return accentByMonth(cells).join()
    })
    expect(new Set(accents).size).toBe(experience.length)
  })

  test('a pointer inside parts the strands and they close again when it leaves', () => {
    const parted = createFigure()
    const calm = createFigure()
    stepFor(parted, 1, { focus: null, pointer: POINTER })
    stepFor(calm, 1, { focus: null, pointer: null })
    const withPointer = litNear(snapshot(parted), POINTER, NEAR_POINTER)
    const without = litNear(snapshot(calm), POINTER, NEAR_POINTER)
    expect(without).toBeGreaterThan(0)
    expect(withPointer).toBeLessThan(without * PARTED_SHARE)
    stepFor(parted, CLOSE_SECONDS, { focus: null, pointer: null })
    stepFor(calm, CLOSE_SECONDS, { focus: null, pointer: null })
    expect(snapshot(parted)).toEqual(snapshot(calm))
  })

  test('step(0) under reduced motion is static, ignoring heat and the pointer', () => {
    const figure = createFigure()
    const first = snapshot(figure)
    for (let k = 0; k < 5; k++) {
      figure.step(0, hot, { focus: null, pointer: POINTER })
      expect(snapshot(figure)).toEqual(first)
    }
  })
})

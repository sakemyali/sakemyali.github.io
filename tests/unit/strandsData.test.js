import { afterEach, describe, expect, test, vi } from 'vitest'

const COLS = 120
const ROWS = 40
const MONTHS = 12
const FRAY_MONTHS = 2
const OUTSIDE_SHARE = 0.15
const SHARED_CELLS = 0.5
const SAME_TONE_CELLS = 0.2
const CLEAN_ROWS = 2
const PART_MONTHS = [1, 2, 7, 8]
const GAP_MONTHS = [4, 5]
const EARLIER_MONTHS = [1, 2]
const LATER_MONTHS = [5, 6]
const DATA = '../../src/data/index.js'
const PAINTERS = '../../src/lab/painters.js'

function role(company, months) {
  return { company, title: 'Role', period: '', lines: [], months }
}

async function figureFor(experience) {
  vi.resetModules()
  vi.doMock(DATA, async (importOriginal) => ({ ...(await importOriginal()), experience }))
  const { PAINTERS: painters } = await import(PAINTERS)
  return painters.experience.create(COLS, ROWS)
}

function snapshot(figure) {
  const cells = []
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) cells.push(figure.level(col, row))
  }
  return cells
}

function stillWith(figure, focus) {
  figure.step(0, () => 0, { focus, pointer: null })
  return snapshot(figure)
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

function rowOfCell(index) {
  return Math.floor(index / COLS)
}

function accentRowsByMonth(cells) {
  const months = Array.from({ length: MONTHS }, () => [])
  cells.forEach((level, index) => {
    if (level === 4) months[monthOfCell(index)].push(rowOfCell(index))
  })
  return months
}

function levelsByMonth(cells) {
  const months = Array.from({ length: MONTHS }, () => [])
  cells.forEach((level, index) => {
    if (level > 0) months[monthOfCell(index)].push(level)
  })
  return months
}

function spread(rows) {
  return Math.max(...rows) - Math.min(...rows)
}

function isCleanStrand(rows) {
  return rows.length > 0 && spread(rows) <= CLEAN_ROWS
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0)
}

function monthsWithout(months, start, end) {
  return months.map((value, month) => ({ value, month })).filter((entry) => entry.month >= start && entry.month < end && entry.value === 0)
}

function shareOutside(months, start, end) {
  const outside = months.filter((_, month) => month < start - FRAY_MONTHS || month >= end + FRAY_MONTHS)
  return sum(outside) / sum(months)
}

function accentCells(cells) {
  return new Set(cells.flatMap((level, index) => (level === 4 ? [index] : [])))
}

function sharedShare(first, second) {
  const both = [...first].filter((cell) => second.has(cell)).length
  return both / Math.min(first.size, second.size)
}

function commonest(values) {
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].sort((first, second) => second[1] - first[1])[0][0]
}

function ownTone(cells, unfocused) {
  return commonest([...cells].map((cell) => unfocused[cell]).filter((level) => level > 0))
}

function pairs(count) {
  return Array.from({ length: count }, (_, first) => Array.from({ length: count - first - 1 }, (_, k) => [first, first + k + 1])).flat()
}

afterEach(() => {
  vi.doUnmock(DATA)
  vi.resetModules()
})

describe('Experience strands with other data', () => {
  test('a role wholly outside 2026 gives no strand and does not throw', async () => {
    const experience = [role('Before', [{ year: 2025, from: 2, to: 5 }]), role('During', [{ year: 2026, from: 3, to: 6 }]), role('After', [{ year: 2027, from: 1, to: null }])]
    const figure = await figureFor(experience)
    expect(() => figure.step(1 / 60, () => 0, { focus: null, pointer: null })).not.toThrow()
    expect(accentCells(stillWith(figure, '0')).size).toBe(0)
    expect(accentCells(stillWith(figure, '2')).size).toBe(0)
    const during = accentByMonth(stillWith(figure, '1'))
    expect(monthsWithout(during, 2, 6)).toEqual([])
    expect(shareOutside(during, 2, 6)).toBeLessThan(OUTSIDE_SHARE)
  })

  test('a role that started in an earlier year and is still running covers the whole axis', async () => {
    const figure = await figureFor([role('Running', [{ year: 2025, from: 6, to: null }])])
    expect(monthsWithout(accentByMonth(stillWith(figure, '0')), 0, MONTHS)).toEqual([])
  })

  test('a role with two parts in the year is clean inside each part and frayed in the gap', async () => {
    const figure = await figureFor([role('Split', [{ year: 2026, from: 2, to: 3 }, { year: 2026, from: 8, to: 9 }])])
    const rows = accentRowsByMonth(stillWith(figure, '0'))
    const partCounts = PART_MONTHS.map((month) => rows[month].length)
    expect(PART_MONTHS.filter((month) => !isCleanStrand(rows[month]))).toEqual([])
    expect(GAP_MONTHS.filter((month) => rows[month].length >= Math.min(...partCounts))).toEqual([])
    expect(GAP_MONTHS.filter((month) => isCleanStrand(rows[month]))).toEqual([])
  })

  test('two roles that hand over in neighbouring months get different tones', async () => {
    const figure = await figureFor([role('Earlier', [{ year: 2026, from: 1, to: 4 }]), role('Later', [{ year: 2026, from: 5, to: 8 }])])
    const toneRows = levelsByMonth(stillWith(figure, null))
    const earlier = commonest(EARLIER_MONTHS.flatMap((month) => toneRows[month]))
    const later = commonest(LATER_MONTHS.flatMap((month) => toneRows[month]))
    expect([earlier, later].every((tone) => tone >= 1 && tone <= 3)).toBe(true)
    expect(later).not.toBe(earlier)
  })

  test('with five roles running at once no two share the same cells and tone', async () => {
    const experience = Array.from({ length: 5 }, (_, index) => role(`Role ${index}`, [{ year: 2026, from: 1, to: null }]))
    const figure = await figureFor(experience)
    const unfocused = stillWith(figure, null)
    const strands = experience.map((_, index) => accentCells(stillWith(figure, String(index))))
    const tones = strands.map((cells) => ownTone(cells, unfocused))
    for (const cells of strands) expect(cells.size).toBeGreaterThan(0)
    const crowded = pairs(strands.length).filter(([first, second]) => sharedShare(strands[first], strands[second]) >= SHARED_CELLS)
    const sameToneTouching = pairs(strands.length).filter(([first, second]) => tones[first] === tones[second] && sharedShare(strands[first], strands[second]) > SAME_TONE_CELLS)
    expect(crowded).toEqual([])
    expect(sameToneTouching).toEqual([])
  })
})

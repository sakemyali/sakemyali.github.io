import { describe, expect, test } from 'vitest'
import { pointerHeat } from '../../src/figures/optionsPaths/barrier.js'
import { isFinished } from '../../src/figures/optionsPaths/reading.js'
import { advanceSimulation, createSimulation, runningPaths } from '../../src/figures/optionsPaths/simulation.js'
import { buildPathSet, stepSpan } from '../../src/lab/figures/pathSet.js'
import { coolKnocked, contactColumn, flareTone, isFlaring, knockDrawnPaths, knockOut } from '../../src/lab/figures/knockOut.js'

const GRID = { cols: 60, rows: 24, cell: 10 }
const PATHS = 24
const WORKERS = 5
const FRAME_SECONDS = 1 / 60
const SET_SECONDS = 8
const HOLD_SECONDS = 3
const KNOCK_HEAT = 0.45
const BARRIER_COLUMNS = 3

function runFor(sigma = 0.3, still = false) {
  return { grid: GRID, pathCount: PATHS, workers: WORKERS, sigma, still }
}

function cold() {
  return 0
}

function hot() {
  return 1
}

function wallAtStart(col) {
  return col < BARRIER_COLUMNS ? 1 : 0
}

function finishedCount(simulation) {
  return simulation.set.paths.filter((path) => isFinished(simulation.set, path)).length
}

function runUntil(simulation, run, heatAt, seconds, visit) {
  for (let frame = 0; frame < seconds / FRAME_SECONDS; frame++) {
    advanceSimulation(simulation, run, FRAME_SECONDS, heatAt)
    visit(simulation)
  }
}

function runUntilFull(simulation, run) {
  for (let frame = 0; frame < SET_SECONDS / FRAME_SECONDS && !isFull(simulation); frame++) advanceSimulation(simulation, run, FRAME_SECONDS, cold)
}

function isFull(simulation) {
  return Boolean(simulation.set) && finishedCount(simulation) === PATHS
}

function countsOver(run, heatAt, seconds) {
  const simulation = createSimulation()
  const counts = []
  let mostRunning = 0
  runUntil(simulation, run, heatAt, seconds, (current) => {
    counts.push(finishedCount(current))
    mostRunning = Math.max(mostRunning, runningPaths(current).length)
  })
  return { simulation, counts, mostRunning }
}

function distinct(values) {
  return [...new Set(values)]
}

function flatSet(rows) {
  const layout = { rows: 20, start: 10, spread: 1, room: 20 }
  const walks = rows.map((row) => Array.from({ length: 6 }, () => (layout.start - row) / layout.room))
  return buildPathSet(6, walks, layout)
}

function reachAll(set) {
  for (const path of set.paths) path.reached = set.cols
}

describe('Monte Carlo simulation', () => {
  test('paths compute a few at a time and the count climbs in steps to the full set', () => {
    const { counts, mostRunning } = countsOver(runFor(), cold, SET_SECONDS)
    const climb = distinct(counts)
    expect(mostRunning).toBeGreaterThan(1)
    expect(mostRunning).toBeLessThanOrEqual(WORKERS)
    expect(climb[0]).toBe(0)
    expect(Math.max(...counts)).toBe(PATHS)
    expect(climb.filter((count) => count > 0 && count < PATHS).length).toBeGreaterThan(2)
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1] || count === 0)).toBe(true)
  })

  test('the same inputs give the same paths', () => {
    const first = countsOver(runFor(), cold, 1).simulation.set.paths.map((path) => path.rows.join())
    const second = countsOver(runFor(), cold, 1).simulation.set.paths.map((path) => path.rows.join())
    expect(second).toEqual(first)
  })

  test('a barrier across the start knocks every path out and none finishes', () => {
    const { simulation, counts } = countsOver(runFor(), wallAtStart, SET_SECONDS)
    expect(Math.max(...counts)).toBe(0)
    expect(simulation.set.paths.filter((path) => path.knocked).length).toBeGreaterThan(0)
  })

  test('after the hold a new set starts from zero', () => {
    const { counts } = countsOver(runFor(), cold, SET_SECONDS + HOLD_SECONDS)
    const full = counts.indexOf(PATHS)
    expect(full).toBeGreaterThan(0)
    expect(counts.slice(full).includes(0)).toBe(true)
  })

  test('a new volatility restarts the set', () => {
    const simulation = createSimulation()
    runUntilFull(simulation, runFor(0.3))
    expect(finishedCount(simulation)).toBe(PATHS)
    const before = simulation.set
    advanceSimulation(simulation, runFor(0.5), FRAME_SECONDS, cold)
    expect(simulation.set).not.toBe(before)
    expect(finishedCount(simulation)).toBe(0)
  })

  test('when still, the whole set is shown finished and heat is ignored', () => {
    const simulation = createSimulation()
    advanceSimulation(simulation, runFor(0.3, true), 0, hot)
    expect(finishedCount(simulation)).toBe(PATHS)
    expect(simulation.set.paths.some((path) => path.knocked)).toBe(false)
  })
})

describe('the pointer barrier', () => {
  test('heat is 1 at the pointer, falls with distance and is 0 when inactive or outside', () => {
    const pointer = { inside: true, x: 105, y: 55 }
    const heatAt = pointerHeat(pointer, GRID, true)
    expect(heatAt(10, 5)).toBe(1)
    expect(heatAt(11, 5)).toBeLessThan(1)
    expect(heatAt(11, 5)).toBeGreaterThan(KNOCK_HEAT)
    expect(heatAt(20, 5)).toBe(0)
    expect(pointerHeat(pointer, GRID, false)(10, 5)).toBe(0)
    expect(pointerHeat({ ...pointer, inside: false }, GRID, true)(10, 5)).toBe(0)
  })
})

describe('stepSpan', () => {
  test('a level step is one cell and a move of n rows covers n cells, never the row before', () => {
    for (let before = 0; before < 12; before++) {
      for (let row = 0; row < 12; row++) {
        const span = stepSpan(row, before)
        expect(span.bottom - span.top + 1).toBe(Math.max(1, Math.abs(row - before)))
        expect(row >= span.top && row <= span.bottom).toBe(true)
        if (row !== before) expect(before >= span.top && before <= span.bottom).toBe(false)
      }
    }
  })
})

describe('knockOut', () => {
  test('knockOut ends the path at the column and starts its flare', () => {
    const path = flatSet([4]).paths[0]
    knockOut(path, 3)
    expect(path).toMatchObject({ end: 3, knocked: true, knockedAge: 0 })
    expect(isFlaring(path, 3)).toBe(true)
    expect(flareTone(path)).toBe(4)
    coolKnocked({ paths: [path] }, 2)
    expect(flareTone(path)).toBe(0)
  })

  test('contactColumn finds the first hot column a path crosses', () => {
    const set = flatSet([4])
    const heatAt = (col, row) => (col >= 2 && row === 4 ? 1 : 0)
    expect(contactColumn(set, set.paths[0], heatAt, 0, set.cols)).toBe(2)
    expect(contactColumn(set, set.paths[0], cold, 0, set.cols)).toBe(-1)
  })

  test('knockDrawnPaths knocks only drawn paths the heat touches', () => {
    const set = flatSet([4, 15])
    reachAll(set)
    knockDrawnPaths(set, (col, row) => (col >= 2 && row === 4 ? 1 : 0))
    expect(set.paths.map((path) => path.knocked)).toEqual([true, false])
    expect(set.paths[0].end).toBe(2)
    const unreached = flatSet([4])
    knockDrawnPaths(unreached, hot)
    expect(unreached.paths[0].knocked).toBe(false)
  })
})

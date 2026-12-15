import { describe, expect, test } from 'vitest'
import { isFinished } from '../../src/figures/optionsPaths/reading.js'
import { advanceSimulation, createSimulation, runningPaths } from '../../src/figures/optionsPaths/simulation.js'
import { stepSpan } from '../../src/lab/figures/pathSet.js'

const GRID = { cols: 60, rows: 24, cell: 10 }
const PATHS = 24
const WORKERS = 5
const FRAME_SECONDS = 1 / 60
const SET_SECONDS = 8
const HOLD_SECONDS = 3

function runFor(sigma = 0.3, still = false) {
  return { grid: GRID, pathCount: PATHS, workers: WORKERS, sigma, still }
}

function finishedCount(simulation) {
  return simulation.set.paths.filter((path) => isFinished(simulation.set, path)).length
}

function runUntil(simulation, run, seconds, visit) {
  for (let frame = 0; frame < seconds / FRAME_SECONDS; frame++) {
    advanceSimulation(simulation, run, FRAME_SECONDS)
    visit(simulation)
  }
}

function runUntilFull(simulation, run) {
  for (let frame = 0; frame < SET_SECONDS / FRAME_SECONDS && !isFull(simulation); frame++) advanceSimulation(simulation, run, FRAME_SECONDS)
}

function isFull(simulation) {
  return Boolean(simulation.set) && finishedCount(simulation) === PATHS
}

function countsOver(run, seconds) {
  const simulation = createSimulation()
  const counts = []
  let mostRunning = 0
  runUntil(simulation, run, seconds, (current) => {
    counts.push(finishedCount(current))
    mostRunning = Math.max(mostRunning, runningPaths(current).length)
  })
  return { simulation, counts, mostRunning }
}

function distinct(values) {
  return [...new Set(values)]
}

describe('Monte Carlo simulation', () => {
  test('paths compute a few at a time and the count climbs in steps to the full set', () => {
    const { counts, mostRunning } = countsOver(runFor(), SET_SECONDS)
    const climb = distinct(counts)
    expect(mostRunning).toBeGreaterThan(1)
    expect(mostRunning).toBeLessThanOrEqual(WORKERS)
    expect(climb[0]).toBe(0)
    expect(Math.max(...counts)).toBe(PATHS)
    expect(climb.filter((count) => count > 0 && count < PATHS).length).toBeGreaterThan(2)
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1] || count === 0)).toBe(true)
  })

  test('the same inputs give the same paths', () => {
    const first = countsOver(runFor(), 1).simulation.set.paths.map((path) => path.rows.join())
    const second = countsOver(runFor(), 1).simulation.set.paths.map((path) => path.rows.join())
    expect(second).toEqual(first)
  })

  test('after the hold a new set starts from zero', () => {
    const { counts } = countsOver(runFor(), SET_SECONDS + HOLD_SECONDS)
    const full = counts.indexOf(PATHS)
    expect(full).toBeGreaterThan(0)
    expect(counts.slice(full).includes(0)).toBe(true)
  })

  test('a new volatility restarts the set', () => {
    const simulation = createSimulation()
    runUntilFull(simulation, runFor(0.3))
    expect(finishedCount(simulation)).toBe(PATHS)
    const before = simulation.set
    advanceSimulation(simulation, runFor(0.5), FRAME_SECONDS)
    expect(simulation.set).not.toBe(before)
    expect(finishedCount(simulation)).toBe(0)
  })

  test('when still, the whole set is shown finished', () => {
    const simulation = createSimulation()
    advanceSimulation(simulation, runFor(0.3, true), 0)
    expect(finishedCount(simulation)).toBe(PATHS)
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

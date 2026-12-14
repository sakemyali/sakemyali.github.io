import { describe, expect, test } from 'vitest'
import { burningShip, fillCounts, julia, mandelbrot } from '../../src/figures/fractol/escape.js'
import { autoNotch, autoState } from '../../src/figures/fractol/auto.js'
import { bandOf, touchesInside } from '../../src/figures/fractol/paint.js'
import { LAUNCH, LIMIT_MAX, LIMIT_MIN, PAN_KEYS, SPAN_MAX, SPAN_MIN, fitView, launchState, nextLimit, panState, toPlane, zoomAt, zoomState } from '../../src/figures/fractol/view.js'

const LIMIT = 4200

describe('escape time', () => {
  test('mandelbrot keeps the cardioid and the period-2 bulb, lets far points escape', () => {
    expect(mandelbrot(0, 0, LIMIT)).toBe(LIMIT)
    expect(mandelbrot(-1, 0, LIMIT)).toBe(LIMIT)
    expect(mandelbrot(1, 0, LIMIT)).toBeLessThan(42)
    expect(mandelbrot(-2.1, 0, LIMIT)).toBeLessThan(42)
  })

  test('julia uses the default constant and starts z at the point', () => {
    expect(julia(0, 0, LIMIT)).toBe(LIMIT)
    expect(julia(0.1, 0.1, LIMIT)).toBe(LIMIT)
    expect(julia(2, 2, LIMIT)).toBeLessThan(42)
  })

  test('burning ship folds both parts before squaring', () => {
    expect(burningShip(0, 0, LIMIT)).toBe(LIMIT)
    expect(burningShip(-1, 0, LIMIT)).toBe(LIMIT)
    expect(burningShip(1, 1, LIMIT)).toBeLessThan(42)
    expect(burningShip(0.5, -0.5, 42)).not.toBe(mandelbrot(0.5, -0.5, 42))
  })

  test('counts never pass the limit and the launch grid matches direct calls', () => {
    const grid = { cols: 7, rows: 7, cell: 100, side: 700 }
    const counts = fillCounts(new Int32Array(49), grid, LAUNCH, 'mandelbrot', 42)
    expect(Math.max(...counts)).toBe(42)
    const step = LAUNCH.span / 700
    expect(counts[3 * 7 + 2]).toBe(mandelbrot(LAUNCH.x + 250 * step, LAUNCH.y + 350 * step, 42))
  })
})

describe('view', () => {
  test('launch view covers -1.21 to 1.12 on both axes', () => {
    const view = fitView(700, 700, { x: LAUNCH.x, y: LAUNCH.y, w: LAUNCH.span, h: LAUNCH.span })
    expect(view.x).toBeCloseTo(-1.21, 12)
    expect(view.y).toBeCloseTo(-1.21, 12)
    expect(view.x + view.span).toBeCloseTo(1.1233, 4)
    expect(toPlane(LAUNCH, 1, 1).y).toBeGreaterThan(toPlane(LAUNCH, 0, 0).y)
  })

  test('zoom keeps the point under the pointer fixed, in and out', () => {
    let view = LAUNCH
    for (const [fx, fy, direction] of [[0.2, 0.7, 1], [0.9, 0.1, 1], [0.4, 0.4, -1], [0.01, 0.99, 1]]) {
      const before = toPlane(view, fx, fy)
      view = zoomAt(view, fx, fy, direction)
      const after = toPlane(view, fx, fy)
      expect(after.x).toBeCloseTo(before.x, 12)
      expect(after.y).toBeCloseTo(before.y, 12)
    }
  })

  test('zoom matches the program formula for one notch in', () => {
    const zoom = 300
    const x = 210
    const next = zoomAt(LAUNCH, x / 700, 0, 1)
    expect(next.x).toBeCloseTo(x / zoom + LAUNCH.x - x / (zoom * 1.42), 12)
    expect(700 / next.span).toBeCloseTo(zoom * 1.42, 9)
  })

  test('iteration limit starts at 42, moves by 10 a notch and stays in 42..4200', () => {
    let state = launchState()
    expect(state.limit).toBe(42)
    state = zoomState(state, 0.5, 0.5, 1)
    expect(state.limit).toBe(52)
    for (let n = 0; n < 600; n += 1) state = zoomState(state, 0.5, 0.5, 1)
    expect(state.depth).toBe(81)
    expect(state.limit).toBe(42 + 81 * 10)
    expect(state.limit).toBeLessThanOrEqual(LIMIT_MAX)
    for (let n = 0; n < 900; n += 1) state = zoomState(state, 0.5, 0.5, -1)
    expect(state.depth).toBe(-8)
    expect(state.limit).toBe(LIMIT_MIN)
    expect(nextLimit(4190, 1)).toBe(4200)
    expect(nextLimit(4200, 1)).toBe(4200)
    expect(nextLimit(52, -1)).toBe(42)
    expect(nextLimit(42, -1)).toBe(42)
  })
})

describe('span clamp and panning', () => {
  test('repeated zoom out stops at the widest span and stays finite', () => {
    let state = launchState()
    for (let n = 0; n < 3000; n += 1) state = zoomState(state, 0.5, 0.5, -1)
    expect(state.view.span).toBeLessThanOrEqual(SPAN_MAX)
    expect(state.view.span).toBeGreaterThan(SPAN_MAX / 1.42)
    expect(Number.isFinite(state.view.x) && Number.isFinite(state.view.y)).toBe(true)
    expect(zoomState(state, 0.5, 0.5, -1)).toBe(state)
  })

  test('repeated zoom in stops at the narrowest span, keeps the pointer fixed and stops the limit too', () => {
    let state = launchState()
    for (let n = 0; n < 3000; n += 1) state = zoomState(state, 0.3, 0.7, 1)
    expect(state.view.span).toBeGreaterThanOrEqual(SPAN_MIN)
    expect(state.view.span).toBeLessThan(SPAN_MIN * 1.42)
    expect(Number.isFinite(state.view.x) && Number.isFinite(state.view.y)).toBe(true)
    const stuck = zoomState(state, 0.3, 0.7, 1)
    expect(stuck).toBe(state)
    expect(stuck.limit).toBe(state.limit)
    expect(zoomAt(state.view, 0.3, 0.7, 1)).toBe(state.view)
  })

  test('an arrow key moves the offset by 42 / zoom, as in the program', () => {
    const zoom = 700 / LAUNCH.span
    const right = panState(launchState(), ...PAN_KEYS.ArrowRight)
    expect(right.view.x).toBeCloseTo(LAUNCH.x + 42 / zoom, 12)
    expect(right.view.y).toBe(LAUNCH.y)
    const up = panState(launchState(), ...PAN_KEYS.ArrowUp)
    expect(up.view.y).toBeCloseTo(LAUNCH.y - 42 / zoom, 12)
    expect(up.view.span).toBe(LAUNCH.span)
    expect(up.limit).toBe(42)
  })
})

describe('auto zoom and bands', () => {
  test('auto zoom holds, steps one notch at a time, then restarts', () => {
    const notches = Array.from({ length: 20 }, (_, n) => autoNotch(n * 1.2 + 0.1))
    expect(notches.slice(0, 4)).toEqual([0, 0, 0, 0])
    expect(Math.max(...notches)).toBe(7)
    expect(notches[16]).toBe(0)
    expect(autoState(600, 126, 3).limit).toBe(72)
  })

  test('inside cells are ink and grey bands rise with the count', () => {
    expect(bandOf(42, 42, 10)).toBe(5)
    expect(bandOf(10, 42, 10)).toBe(0)
    expect(bandOf(41, 42, 10)).toBe(3)
  })

  test('an escaping cell is an edge only when a 4-neighbour reached the limit, without wrapping rows', () => {
    const counts = Int32Array.from([1, 1, 42, 1, 1, 1])
    expect(touchesInside(counts, 3, 2, 1, 42)).toBe(true)
    expect(touchesInside(counts, 3, 2, 5, 42)).toBe(true)
    expect(touchesInside(counts, 3, 2, 3, 42)).toBe(false)
    expect(touchesInside(counts, 3, 2, 0, 42)).toBe(false)
  })
})

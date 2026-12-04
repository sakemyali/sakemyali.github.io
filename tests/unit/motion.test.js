import { describe, expect, test } from 'vitest'
import {
  clamp,
  cubicInOut,
  cubicOut,
  fit,
  smoothstep,
} from '../../src/lib/motion.js'

const STEPS = Array.from({ length: 101 }, (_, k) => k / 100)
const EASINGS = { cubicOut, cubicInOut }

function backwards(values) {
  return values.slice(1).filter((v, k) => v < values[k])
}

describe.each(Object.entries(EASINGS))('%s', (_, ease) => {
  test('starts at 0 and ends at 1', () => {
    expect(ease(0)).toBeCloseTo(0, 12)
    expect(ease(1)).toBeCloseTo(1, 12)
  })

  test('never moves backwards and stays within 0..1', () => {
    const values = STEPS.map(ease)
    expect(backwards(values)).toEqual([])
    expect(values.filter((v) => v < 0 || v > 1)).toEqual([])
  })
})

describe('motion helpers', () => {
  test('clamp holds a value inside its bounds', () => {
    expect(clamp(-1)).toBe(0)
    expect(clamp(2)).toBe(1)
    expect(clamp(0.4)).toBe(0.4)
    expect(clamp(12, 3, 9)).toBe(9)
  })

  test('cubicInOut is symmetric about its middle', () => {
    for (const t of STEPS) {
      expect(cubicInOut(t) + cubicInOut(1 - t)).toBeCloseTo(1, 12)
    }
  })

  test('smoothstep is 0 below, 1 above and half way in the middle', () => {
    expect(smoothstep(2, 4, 1)).toBe(0)
    expect(smoothstep(2, 4, 5)).toBe(1)
    expect(smoothstep(2, 4, 3)).toBeCloseTo(0.5, 12)
    expect(backwards(STEPS.map((t) => smoothstep(0, 1, t)))).toEqual([])
  })

  test('fit maps a range and clamps outside it', () => {
    expect(fit(5, 0, 10, 100, 200)).toBe(150)
    expect(fit(-5, 0, 10, 100, 200)).toBe(100)
    expect(fit(50, 0, 10, 100, 200)).toBe(200)
  })

  test('fit applies the easing it is given', () => {
    expect(fit(5, 0, 10, 0, 1, cubicOut)).toBeCloseTo(cubicOut(0.5), 12)
  })
})

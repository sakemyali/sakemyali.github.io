import { describe, expect, test } from 'vitest'
import {
  HUES,
  LEVELS,
  PALETTES,
  buildLut,
  labToHex,
  swatches,
} from '../../src/lab/colour.js'

const HEX = /^#[0-9a-f]{6}$/i
const WHITE = '#FFFFFF'
const ENGINE_BANDS = 6

function channel(hex, k) {
  return parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16) / 255
}

function luminance(hex) {
  const [r, g, b] = [0, 1, 2].map((k) => channel(hex, k))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function hueLevels(lut, hue) {
  const start = 1 + hue * LEVELS
  return lut.slice(start, start + LEVELS)
}

function rises(values) {
  return values.slice(1).filter((v, k) => v > values[k] + 0.01)
}

describe.each(PALETTES)('palette $name', (palette) => {
  const lut = buildLut(palette)
  const tints = swatches(palette)

  test('look-up table holds the rest colour and every hue level', () => {
    expect(lut.length).toBe(1 + HUES * LEVELS)
    expect(lut[0]).toBe(WHITE)
    expect(lut.filter((hex) => !HEX.test(hex))).toEqual([])
  })

  test('first and last hues end on the first and last stops', () => {
    expect(hueLevels(lut, 0).at(-1)).toBe(tints[0])
    expect(hueLevels(lut, HUES - 1).at(-1)).toBe(tints.at(-1))
  })

  test('each hue darkens from near white to its full colour', () => {
    for (let hue = 0; hue < HUES; hue++) {
      const levels = hueLevels(lut, hue).map(luminance)
      expect(rises(levels)).toEqual([])
      expect(levels[0]).toBeGreaterThan(0.85)
    }
  })

  test('stops fit the heat bands the engine draws', () => {
    expect(tints.length).toBeGreaterThanOrEqual(2)
    expect(tints.length).toBeLessThanOrEqual(ENGINE_BANDS)
    expect(tints.filter((hex) => !HEX.test(hex))).toEqual([])
  })

  test('swatches are the stops in hex', () => {
    expect(tints).toEqual(palette.stops.map(labToHex))
  })
})

describe('palettes', () => {
  test('keys and names are unique', () => {
    expect(new Set(PALETTES.map((p) => p.key)).size).toBe(PALETTES.length)
    expect(new Set(PALETTES.map((p) => p.name)).size).toBe(PALETTES.length)
  })
})

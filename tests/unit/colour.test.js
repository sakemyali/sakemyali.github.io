import { describe, expect, test } from 'vitest'
import { PALETTES, labToHex, swatches } from '../../src/lab/colour.js'

const HEX = /^#[0-9a-f]{6}$/i
const ENGINE_BANDS = 6

describe.each(PALETTES)('palette $name', (palette) => {
  const tints = swatches(palette)

  test('stops fit the heat bands the engine draws', () => {
    expect(tints.length).toBeGreaterThanOrEqual(2)
    expect(tints.length).toBeLessThanOrEqual(ENGINE_BANDS)
  })

  test('swatches are the stops in hex', () => {
    expect(tints).toEqual(palette.stops.map(labToHex))
    expect(tints.filter((hex) => !HEX.test(hex))).toEqual([])
  })
})

describe('palettes', () => {
  test('keys and names are unique', () => {
    expect(new Set(PALETTES.map((p) => p.key)).size).toBe(PALETTES.length)
    expect(new Set(PALETTES.map((p) => p.name)).size).toBe(PALETTES.length)
  })

  test('labToHex clamps colours outside the screen gamut', () => {
    expect(labToHex([2, 0, 0])).toBe('#ffffff')
    expect(labToHex([-1, 0, 0])).toBe('#000000')
  })
})

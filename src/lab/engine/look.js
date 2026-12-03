import { buildLut, labToHex } from '../colour.js'
import { BANDS, GREYS, SURFACE, TONES } from './constants.js'

export function shadesFor(palette) {
  const colours = buildLut(palette).slice(1)
  const fire = palette.stops.map(labToHex)
  const padding = [...fire, ...Array(BANDS - fire.length).fill(fire[fire.length - 1])]
  return { lut: [null, SURFACE, ...GREYS, ...TONES, ...colours, ...padding], bands: fire.length }
}

import { labToHex } from '../colour.js'
import { BANDS, TONES } from './constants.js'

export function shadesFor(palette) {
  const fire = palette.stops.map(labToHex)
  const padding = [...fire, ...Array(BANDS - fire.length).fill(fire[fire.length - 1])]
  return { lut: [null, ...TONES, ...padding], bands: fire.length }
}

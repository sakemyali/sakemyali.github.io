import { labToHex } from '../colour.js'
import { BEAD_COLOURS } from '../idle/colours.js'
import { BANDS, TONES } from './constants.js'

export function shadesFor(palette) {
  const fire = palette.stops.map(labToHex)
  const padding = [...fire, ...Array(BANDS - fire.length).fill(fire[fire.length - 1])]
  return { lut: [null, ...TONES, ...padding, ...BEAD_COLOURS], bands: fire.length }
}

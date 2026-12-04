import { labToHex } from '../colour.js'
import { FIGHTER_COLOURS } from '../idle/palette.js'
import { BANDS, TONES } from './constants.js'

export function shadesFor(palette) {
  const fire = palette.stops.map(labToHex)
  const padding = [...fire, ...Array(BANDS - fire.length).fill(fire[fire.length - 1])]
  return { lut: [null, ...TONES, ...padding, ...FIGHTER_COLOURS], bands: fire.length }
}

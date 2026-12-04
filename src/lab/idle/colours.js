import { PALETTES, labToHex } from '../colour.js'
import { FIGHTER_COLOURS } from './palette.js'

const FIRE = PALETTES[0].stops.map(labToHex)
const CHESS_COLOURS = ['#1A1A18', '#FFFFFF', '#EDEDE8', '#55554F', '#8E8E88', '#C9C9C3', ...FIRE]
const FIRST = FIGHTER_COLOURS.length + 1

export const BEAD_COLOURS = [...FIGHTER_COLOURS, ...CHESS_COLOURS]

export const CHESS = {
  ink: FIRST,
  white: FIRST + 1,
  board: FIRST + 2,
  ash: [FIRST + 3, FIRST + 4, FIRST + 5],
  fire: FIRE.map((colour, index) => FIRST + 6 + index),
}

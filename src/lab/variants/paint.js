import { HUE_FIXED } from '../engine/constants.js'

export function paintTile(grid, i, hue) {
  grid.tint[i] = 1
  grid.hue[i] = hue
  grid.mode[i] = HUE_FIXED
}

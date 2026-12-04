import { PITCH } from '../engine/constants.js'

export const BEAD = PITCH / 3

const cache = new WeakMap()

export function snap(value) {
  return Math.round(value / BEAD) * BEAD
}

function runsIn(tones, width) {
  const runs = []
  const rows = tones.length / width
  for (let row = 0; row < rows; row++) {
    let col = 0
    while (col < width) {
      const tone = tones[row * width + col]
      let end = col + 1
      while (end < width && tones[row * width + end] === tone) end++
      if (tone) runs.push({ tone, col, row, length: end - col })
      col = end
    }
  }
  return runs
}

export function runsOf(tones, width) {
  if (!cache.has(tones)) cache.set(tones, runsIn(tones, width))
  return cache.get(tones)
}

export function mirroredCol(col, length, width, mirrored) {
  return mirrored ? width - col - length : col
}
